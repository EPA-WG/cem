//! Scoped, bounded CEMT imports for native SSR and browser comparison.
use crate::render::{
    self, CompileTemplateOptions, TemplateArtifact, TemplateModuleClosure, TemplateModuleSource,
};
use cem_ml::{
    content_cache::ContentHash,
    module_resolution::{
        CemModuleUrlContext, CemModuleUrlFrame, CemModuleUrlReferrer,
        CemModuleUrlResolutionPurpose, CemModuleUrlResolutionRequest, CemModuleUrlResolver,
        CemResolutionContextHandle, CemScopedModuleUrlResolver,
    },
    resolver::ssr_resource_url,
    transform_template::{
        parse_cem_native_template_module_options, TransformTemplateModuleParseRequest,
    },
};
use std::collections::BTreeMap;

pub(crate) const MODULES_ATTRIBUTE: &str = "data-cem-ssr-modules";
pub(crate) const MODULE_TYPE: &str = "text/cem-ml";
pub(crate) const MAX_MODULE_BYTES: usize = 64 * 1024;
pub(crate) const MAX_CLOSURE_BYTES: usize = 1024 * 1024;
pub(crate) const MAX_MODULES: usize = 64;
const MAX_DEPTH: usize = 8;

pub(crate) type ReadModule<'a> = dyn FnMut(&str) -> Result<String, String> + 'a;

pub(crate) fn compile(
    source: &str,
    root: &str,
    options: &CompileTemplateOptions,
    read: &mut ReadModule<'_>,
) -> Result<TemplateArtifact, String> {
    let mut imports = Imports {
        read,
        modules: Vec::new(),
        sources: BTreeMap::new(),
        active: vec![root.to_owned()],
        remaining: MAX_CLOSURE_BYTES,
    };
    imports.visit(source, root, &[], MAX_DEPTH)?;
    if imports.modules.is_empty() {
        return Ok(render::compile_template(source, options));
    }
    let closure = TemplateModuleClosure {
        root_uri: root.into(),
        root_content_hash: ContentHash::from_blake3(source.as_bytes()).header_value(),
        modules: imports.modules,
        ..Default::default()
    };
    Ok(render::compile_template_module_closure(
        source, &closure, options,
    ))
}

struct Imports<'a, 'read> {
    read: &'a mut ReadModule<'read>,
    modules: Vec<TemplateModuleSource>,
    sources: BTreeMap<String, (String, Vec<CemModuleUrlFrame>)>,
    active: Vec<String>,
    remaining: usize,
}

impl Imports<'_, '_> {
    fn visit(
        &mut self,
        source: &str,
        uri: &str,
        parents: &[CemModuleUrlFrame],
        limit: usize,
    ) -> Result<(), String> {
        let parsed =
            parse_cem_native_template_module_options(TransformTemplateModuleParseRequest {
                template: cem_ml::engine::TemplateInput {
                    uri: uri.into(),
                    bytes: source.as_bytes().to_vec(),
                    identity: None,
                    root_scope: Default::default(),
                },
            });
        if let Some(error) = parsed
            .diagnostics
            .iter()
            .find(|d| d.severity.is_hard_violation())
        {
            return Err(format!("{}: {}", error.code, error.message));
        }
        let options = parsed.module_options;
        if options.imports.is_empty() {
            return Ok(());
        }
        let limit = limit.min(options.limits.max_import_depth as usize);
        if parents.len() >= limit {
            return Err("SSR template import depth exceeded".into());
        }
        let compiled = render::compile_template(
            source,
            &CompileTemplateOptions {
                skip_cemt_function_bodies: true,
                ..Default::default()
            },
        );
        if let Some(error) = compiled
            .diagnostics
            .iter()
            .find(|d| d.severity.is_hard_violation())
        {
            return Err(format!("{}: {}", error.code, error.message));
        }
        let mut frames = parents.to_vec();
        let mut frame = CemModuleUrlFrame::new(uri, uri);
        if let Some(map) = compiled.module_map {
            frame.scopes = map.scopes;
            frame.specifiers = map.specifiers;
        }
        frames.push(frame);
        let handle = CemResolutionContextHandle::new(uri);
        let resolver = CemScopedModuleUrlResolver::new().with_context(
            handle.clone(),
            CemModuleUrlContext {
                identity: uri.into(),
                resolver_identity: "ssr-template/1".into(),
                resource_policy_stamp: "explicit-public-reads".into(),
                frames: frames.clone(),
            },
        );
        for import in options.imports {
            if import.kind
                != cem_ml::transform_template::TransformTemplateModuleDependencyKind::Import
                || import.identity.is_some()
            {
                return Err("Unsupported SSR template import identity or dependency kind".into());
            }
            if self.modules.len() >= MAX_MODULES {
                return Err("SSR template import count exceeded".into());
            }
            let resolved = resolver
                .resolve_module_url(&CemModuleUrlResolutionRequest {
                    purpose: CemModuleUrlResolutionPurpose::TemplateSlice,
                    authored_specifier: import.uri,
                    current_context: handle.clone(),
                    referrer: Some(CemModuleUrlReferrer::Url(uri.into())),
                    source_map: Default::default(),
                })
                .map_err(|error| error.to_string())?;
            let url = resolved.resolved_url;
            if url.len() > 4096
                || url.contains(['?', '#'])
                || ssr_resource_url(&url).as_deref() != Ok(url.as_str())
                || resolved.integrity.is_some()
                || resolved
                    .content_type_hint
                    .as_deref()
                    .is_some_and(|hint| hint != MODULE_TYPE)
            {
                return Err(format!(
                    "SSR template import requires an exact public {MODULE_TYPE} URL: {url}"
                ));
            }
            if self.active.contains(&url) {
                return Err(format!("SSR template import cycle at {url}"));
            }
            let existing = self.sources.get(&url);
            if existing.is_some_and(|(_, scope)| scope != &frames) {
                return Err(format!(
                    "SSR template import reached under conflicting scopes: {url}"
                ));
            }
            let fresh = existing.is_none();
            let imported = if let Some((text, _)) = existing {
                text.clone()
            } else {
                let text = (self.read)(&url)?;
                if text.len() > MAX_MODULE_BYTES {
                    return Err("SSR template source exceeds its byte limit".into());
                }
                self.remaining = self
                    .remaining
                    .checked_sub(text.len())
                    .ok_or("SSR template closure exceeds its byte limit")?;
                self.sources
                    .insert(url.clone(), (text.clone(), frames.clone()));
                text
            };
            // Count each edge, including aliases to the same source.
            self.modules.push(TemplateModuleSource {
                alias: import.alias,
                parent_uri: (!parents.is_empty()).then(|| uri.into()),
                uri: url.clone(),
                content_hash: ContentHash::from_blake3(imported.as_bytes()).header_value(),
                source: imported.clone(),
            });
            if fresh {
                self.active.push(url.clone());
                self.visit(&imported, &url, &frames, limit)?;
                self.active.pop();
            }
        }
        Ok(())
    }
}
