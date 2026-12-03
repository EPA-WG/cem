//! Fresh native admission of a captured canonical SSR host. Serialized readiness
//! flags and hashes confer no authority: compatible output is recomputed locally.
use crate::ssr_browser_resources::{SourceReceipt, PAYLOAD_ATTRIBUTE, STYLESHEETS_ATTRIBUTE};
use crate::{
    eval::{AtomValue, Item},
    instance_island as island,
    render::{
        compile_template, project_render_plan_with_origins, render_compiled_template_with_control,
        CompileTemplateOptions, RenderPlanAttribute, RenderPlanNode,
    },
};
use cem_ml::import::element_tree::{
    canonical_cem_payload_type, retain_captured_cem_payload, retain_verified_captured_cem_payload,
    MAX_CEM_PAYLOAD_SOURCE_BYTES,
};
use cem_ml::operation_control::{OperationControl, ROOT_EXECUTION_SCOPE_ID};
use cem_ml::schema::registry::HTML_NAMESPACE_URI;
use std::{collections::{BTreeMap, BTreeSet, VecDeque}, rc::Rc};
#[path = "resume_controls.rs"]
mod controls;
#[path = "resume_stylesheets.rs"]
mod stylesheets;
use stylesheets::StylesheetReads;

pub const PROFILE: &str = "cem-native-inline/1";
pub const PROFILE_ATTRIBUTE: &str = "data-cem-ssr-profile";
#[derive(Debug, PartialEq, Eq, serde::Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum ResumeDecision {
    Adopt,
    RenderOnLoad,
}
#[derive(Debug, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NativeSsrResume {
    pub decision: ResumeDecision,
    pub instance_id: String,
    pub declaration_version: Option<String>,
    pub source_key: String,
    pub instance_stylesheets: bool,
    pub stateful: bool,
    #[serde(skip_serializing_if = "BTreeMap::is_empty")]
    pub reflected_defaults: BTreeMap<String, String>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub controls: Vec<controls::ControlProof>,
}

#[derive(serde::Deserialize)]
#[serde(deny_unknown_fields)]
pub struct NestedDeclaration {
    pub tag: String,
    pub version: String,
    pub source: String,
}

#[derive(serde::Serialize)]
pub struct NativeSsrGroup {
    pub participants: Vec<NativeSsrResume>,
}

struct Group<'a> {
    declarations: BTreeMap<&'a str, (&'a str, &'a str)>,
    declaration_nodes: BTreeMap<String, &'a Item>,
    registry: BTreeSet<String>,
    ids: BTreeSet<String>,
    participants: Vec<NativeSsrResume>,
    remaining_source_bytes: usize,
    payload_reads: BTreeMap<String, Vec<u8>>,
    stylesheet_reads: StylesheetReads,
    declaration_contexts: BTreeMap<String, Option<String>>,
    module_reads: BTreeMap<String, Vec<u8>>,
    used_modules: BTreeSet<String>,
}

struct ParentInput<'a> {
    attributes: BTreeMap<String, String>,
    payload: &'a [RenderPlanNode],
    controls: &'a mut controls::Projection,
    under_form: bool,
}
pub fn versions_compatible(a: &str, b: &str) -> bool {
    if !cem_ml::schema::document_model::is_canonical_semver(a)
        || !cem_ml::schema::document_model::is_canonical_semver(b)
    {
        return false;
    }
    fn parts(value: &str) -> (&str, Option<&str>) {
        let value = value.split('+').next().unwrap();
        value
            .split_once('-')
            .map_or((value, None), |(a, b)| (a, Some(b)))
    }
    let (a, ap) = parts(a);
    let (b, bp) = parts(b);
    if ap.is_some() || bp.is_some() {
        return a == b && ap == bp;
    }
    let a = a.split('.').collect::<Vec<_>>();
    let b = b.split('.').collect::<Vec<_>>();
    a[0] == b[0] && (a[0] != "0" || a[1] == b[1] && (a[1] != "0" || a[2] == b[2]))
}
fn fail() -> String {
    "cem.ssr.resume_refused: canonical island, host, output or passive profile is invalid".into()
}
fn text(i: &Item) -> Result<String, String> {
    island::field(i, "value").ok_or_else(fail)
}
fn kind(i: &Item) -> Option<String> {
    island::field(i, "kind")
}
fn whitespace(i: &Item) -> bool {
    matches!(kind(i).as_deref(), Some("text" | "whitespace"))
        && text(i).is_ok_and(|s| s.trim().is_empty())
}
fn marker(i: &Item, name: &str) -> bool {
    kind(i).as_deref() == Some("comment") && text(i).as_deref() == Ok(name)
}
pub fn admit(
    host: &Item,
    tag: &str,
    current_version: &str,
    source: &str,
    c: &OperationControl,
) -> Result<NativeSsrResume, String> {
    admit_group(host, tag, current_version, source, &[], c)
        .map(|mut group| group.participants.remove(0))
}

pub fn admit_group(
    host: &Item,
    tag: &str,
    current_version: &str,
    source: &str,
    nested: &[NestedDeclaration],
    c: &OperationControl,
) -> Result<NativeSsrGroup, String> {
    admit_group_with_styles(host, tag, current_version, source, nested, &[], c)
}

pub fn admit_group_with_styles(
    host: &Item,
    tag: &str,
    current_version: &str,
    source: &str,
    nested: &[NestedDeclaration],
    declaration_nodes: &[Item],
    c: &OperationControl,
) -> Result<NativeSsrGroup, String> {
    admit_group_with_resource_reads(
        host,
        tag,
        current_version,
        source,
        nested,
        declaration_nodes,
        BTreeMap::new(),
        c,
    )
}

pub fn admit_group_with_resource_reads(
    host: &Item,
    tag: &str,
    current_version: &str,
    source: &str,
    nested: &[NestedDeclaration],
    declaration_nodes: &[Item],
    payload_reads: BTreeMap<String, Vec<u8>>,
    c: &OperationControl,
) -> Result<NativeSsrGroup, String> {
    admit_group_with_stylesheet_reads(
        host, tag, current_version, source, nested, declaration_nodes,
        payload_reads, BTreeMap::new(), c,
    )
}

pub fn admit_group_with_stylesheet_reads(
    host: &Item,
    tag: &str,
    current_version: &str,
    source: &str,
    nested: &[NestedDeclaration],
    declaration_nodes: &[Item],
    payload_reads: BTreeMap<String, Vec<u8>>,
    stylesheet_reads: BTreeMap<String, Vec<u8>>,
    c: &OperationControl,
) -> Result<NativeSsrGroup, String> {
    admit_group_with_stylesheet_grants(
        host, tag, current_version, source, nested, declaration_nodes, payload_reads,
        stylesheet_reads, &BTreeSet::new(), BTreeMap::new(), c,
    )
}

pub(crate) fn admit_group_with_stylesheet_grants(
    host: &Item,
    tag: &str,
    current_version: &str,
    source: &str,
    nested: &[NestedDeclaration],
    declaration_nodes: &[Item],
    payload_reads: BTreeMap<String, Vec<u8>>,
    stylesheet_reads: BTreeMap<String, Vec<u8>>,
    stylesheet_grants: &BTreeSet<String>,
    module_reads: BTreeMap<String, Vec<u8>>,
    c: &OperationControl,
) -> Result<NativeSsrGroup, String> {
    let mut source_bytes = source.len();
    if nested.len() >= 64
        || declaration_nodes.len() > 64
        || tag.len() > 256
        || current_version.len() > 1024
    {
        return Err(fail());
    }
    let stylesheet_reads = if stylesheet_reads.is_empty() && stylesheet_grants.is_empty() {
        StylesheetReads::default()
    } else {
        let host = crate::eval::retained_cem_node(host).ok_or_else(fail)?;
        let owner = host.owner();
        StylesheetReads::new(
            owner.document_uri().ok_or_else(fail)?,
            owner.base_uri().ok_or_else(fail)?,
            stylesheet_reads,
            stylesheet_grants,
        )?
    };
    let mut group = Group {
        declarations: BTreeMap::new(),
        declaration_nodes: BTreeMap::new(),
        registry: BTreeSet::new(),
        ids: BTreeSet::new(),
        participants: vec![],
        remaining_source_bytes: 1024 * 1024,
        payload_reads,
        stylesheet_reads,
        declaration_contexts: BTreeMap::new(),
        module_reads,
        used_modules: BTreeSet::new(),
    };
    for declaration in nested {
        source_bytes = source_bytes.saturating_add(declaration.source.len());
        if !declaration.tag.contains('-')
            || declaration.tag == "cem-element"
            || declaration.tag.len() > 256
            || declaration.version.len() > 1024
            || (declaration.tag == tag && (declaration.source != source || declaration.version != current_version))
            || group
                .declarations
                .insert(
                    &declaration.tag,
                    (&declaration.version, &declaration.source),
                )
                .is_some()
        {
            return Err(fail());
        }
        group.registry.insert(declaration.tag.clone());
    }
    if source_bytes > 1024 * 1024 {
        return Err(fail());
    }
    for declaration in declaration_nodes {
        island::bounded_root(declaration, c)?;
        let declared = island::attrs(declaration)?.remove("tag").ok_or_else(fail)?;
        if !island::is_element(declaration, "cem-element", HTML_NAMESPACE_URI)
            || (declared != tag && !group.registry.contains(&declared))
            || group
                .declaration_nodes
                .insert(declared, declaration)
                .is_some()
        {
            return Err(fail());
        }
    }
    island::bounded_root(host, c)?;
    group.admit_member(host, tag, current_version, source, None, 0, c)?;
    if !group.payload_reads.is_empty() || !group.stylesheet_reads.all_used()
        || group.module_reads.len() != group.used_modules.len()
    {
        return Err(fail());
    }
    Ok(NativeSsrGroup {
        participants: group.participants,
    })
}

fn verify_document_map(
    attributes: &BTreeMap<String, String>,
    base: &str,
    reads: &BTreeMap<String, Vec<u8>>,
    used: &mut BTreeSet<String>,
) -> Result<Option<cem_ml::module_resolution::CemModuleUrlFrame>, String> {
    use crate::ssr_modules::{
        document_map, DOCUMENT_MAP_ATTRIBUTE, DOCUMENT_MAP_INPUT, EXTERNAL_MAP_ATTRIBUTE,
        EXTERNAL_MAP_INPUT, MAP_TYPE, MAX_MODULE_BYTES,
    };
    let fail = || "cem.ssr.resume_document_map".to_owned();
    let binding = || reads.get(DOCUMENT_MAP_INPUT).ok_or_else(fail);
    let frame = match (attributes.get(DOCUMENT_MAP_ATTRIBUTE), attributes.get(EXTERNAL_MAP_ATTRIBUTE)) {
        (Some(hash), None) => {
            let bytes = binding()?;
            if cem_ml::content_cache::ContentHash::from_blake3(bytes).hex != *hash {
                return Err(fail());
            }
            document_map(bytes, base)?
        }
        (None, Some(raw)) if raw.len() <= 8192 => {
            let authored = std::str::from_utf8(binding()?).map_err(|_| fail())?;
            let url = crate::ssr_page::ssr_resource::public_resource_url(base, authored, None)
                .ok_or_else(fail)?;
            let bytes = reads.get(EXTERNAL_MAP_INPUT).ok_or_else(fail)?;
            let receipt = SourceReceipt::verify(raw, bytes, MAP_TYPE, MAX_MODULE_BYTES)?;
            if receipt.url != url {
                return Err(fail());
            }
            used.insert(EXTERNAL_MAP_INPUT.into());
            document_map(bytes, &url)?
        }
        (None, None) => return Ok(None),
        _ => return Err(fail()),
    };
    used.insert(DOCUMENT_MAP_INPUT.into());
    Ok(Some(frame))
}

fn verify_template_modules(
    source: &str,
    base: &str,
    raw: &str,
    options: &CompileTemplateOptions,
    document_frame: Option<&cem_ml::module_resolution::CemModuleUrlFrame>,
    reads: &BTreeMap<String, Vec<u8>>,
    used: &mut BTreeSet<String>,
) -> Result<crate::render::TemplateArtifact, String> {
    use crate::ssr_modules::{self, MAX_MODULE_BYTES, MAX_MODULES, MODULE_TYPE};
    let fail = || "cem.ssr.resume_template_import_identity".to_owned();
    if raw.len() > 64 * 1024 {
        return Err(fail());
    }
    let entries: Vec<SourceReceipt> = serde_json::from_str(raw).map_err(|_| fail())?;
    if entries.is_empty() || entries.len() > MAX_MODULES {
        return Err(fail());
    }
    let mut receipts = BTreeMap::new();
    for receipt in entries {
        if receipts.insert(receipt.url.clone(), receipt).is_some() {
            return Err(fail());
        }
    }
    let artifact = ssr_modules::compile(source, base, options, document_frame, &mut |url| {
        let receipt = receipts.remove(url).ok_or_else(fail)?;
        let bytes = reads.get(url).ok_or_else(fail)?;
        receipt.check_bytes(bytes, MODULE_TYPE, MAX_MODULE_BYTES)?;
        let text = std::str::from_utf8(bytes).map_err(|_| fail())?;
        used.insert(url.to_owned());
        Ok(text.to_owned())
    })?;
    if !receipts.is_empty() {
        return Err(fail());
    }
    Ok(artifact)
}

// HTML materializes native reference occurrences as their targets. Restore
// the canonical payload reference for the fresh comparison render.
fn restore_payload_reference(
    data: &mut crate::render::TemplateData,
    host: &Item,
    section: &Item,
    template: &Item,
) -> Result<(), String> {
    use crate::instance_island::construct::{attribute, element, PREFIXES};
    let origin = section.source_map().ok_or_else(fail)?;
    let anchor = crate::eval::retained_cem_node(host).ok_or_else(fail)?;
    let attributes = island::attrs(section)?
        .iter()
        .map(|(name, value)| attribute(name, value, &origin))
        .collect();
    let node = element(
        "payload",
        island::PARTS[3].1,
        Some(PREFIXES[4]),
        attributes,
        vec![RenderPlanNode::Reference {
            reference: cem_ml::value::CemReference::new(vec![template.clone()]),
            source_map: template.source_map().ok_or_else(fail)?,
        }],
        &origin,
    );
    let [Item::Record(fields)] = data
        .bindings
        .get_mut("datadom")
        .ok_or_else(fail)?
        .items
        .as_mut_slice()
    else {
        return Err(fail());
    };
    fields.insert(
        "payload".into(),
        crate::eval::output::output_nodes_with_source(vec![node], anchor).items,
    );
    Ok(())
}

impl Group<'_> {
    fn admit_member(
        &mut self,
        host: &Item,
        tag: &str,
        current_version: &str,
        source: &str,
        parent: Option<ParentInput<'_>>,
        depth: usize,
        c: &OperationControl,
    ) -> Result<(), String> {
        c.check_scope(ROOT_EXECUTION_SCOPE_ID).map_err(|_| fail())?;
        self.remaining_source_bytes = self
            .remaining_source_bytes
            .checked_sub(source.len())
            .ok_or_else(fail)?;
        if self.participants.len() >= 64
            || depth > 64
            || !island::is_element(host, tag, HTML_NAMESPACE_URI)
        {
            return Err(fail());
        }
        let source_key = host
            .view()
            .and_then(|view| view.provenance())
            .and_then(|source| source.source_key)
            .ok_or_else(fail)?;
        let children = island::children(host)?;
        let templates = children
            .iter()
            .enumerate()
            .filter(|(_, i)| island::is_element(i, "template", HTML_NAMESPACE_URI))
            .collect::<Vec<_>>();
        let [(ti, template)] = templates.as_slice() else {
            return Err(fail());
        };
        let mut template_attrs = island::attrs(template)?;
        let payload_receipt = template_attrs.remove(PAYLOAD_ATTRIBUTE);
        let stylesheet_manifest = template_attrs.remove(STYLESHEETS_ATTRIBUTE);
        let payload_bytes = self.payload_reads.remove(&source_key);
        if payload_receipt.is_some() != payload_bytes.is_some()
            || !children[..*ti].iter().all(whitespace)
            || template_attrs
                != BTreeMap::from([
                    ("data-cem-island".into(), "instance".into()),
                    (PROFILE_ATTRIBUTE.into(), PROFILE.into()),
                ])
        {
            return Err(fail());
        }
        let roots = island::elements(template)?;
        let [root] = roots.as_slice() else {
            return Err(fail());
        };
        let parts = island::elements(root)?;
        let hydration = parts.first().ok_or_else(fail)?;
        let fields = island::hydration_fields(hydration)?;
        let instance_id = fields
            .get("instanceId")
            .filter(|s| !s.trim().is_empty() && s.len() <= 256 && !s.chars().any(char::is_control))
            .ok_or_else(fail)?
            .clone();
        if !self.ids.insert(instance_id.clone()) {
            return Err(fail());
        }
        let payload_part = parts.get(3).ok_or_else(fail)?;
        let payload_attrs = island::attrs(payload_part)?;
        if payload_attrs.contains_key("data-cem-external-payload") != payload_receipt.is_some() {
            return Err(fail());
        }
        let payload = island::children(payload_part)?;
        let explicit = payload_attrs
            .get("data-cem-explicit-payload")
            .is_some_and(|value| value == "true");
        let source_payload = match payload_attrs.get("content-type").map(String::as_str) {
            Some("text/html") if payload_receipt.is_none() => None,
            Some("text/cem-ml") if explicit => {
                let [template] = payload.as_slice() else {
                    return Err(fail());
                };
                let native = crate::eval::retained_cem_node(template).ok_or_else(fail)?;
                let source = if let Some((raw, bytes)) =
                    payload_receipt.as_deref().zip(payload_bytes.as_deref())
                {
                    let receipt = SourceReceipt::verify(
                        raw,
                        bytes,
                        "text/cem-ml",
                        MAX_CEM_PAYLOAD_SOURCE_BYTES,
                    )?;
                    retain_verified_captured_cem_payload(
                        native.owner().clone(),
                        native.node_id(),
                        &receipt.url,
                        bytes,
                        c,
                        &island::LIMITS,
                    )
                } else {
                    retain_captured_cem_payload(
                        native.owner().clone(),
                        native.node_id(),
                        c,
                        &island::LIMITS,
                    )
                };
                Some(source.map_err(|_| fail())?)
            }
            _ => return Err(fail()),
        };
        let mut data = island::bind_root(root, &instance_id, c, source_payload.as_ref(), true)?;
        if payload_receipt.is_some() {
            restore_payload_reference(&mut data, host, payload_part, &payload[0])?;
        }
        let mut saved = BTreeMap::new();
        for a in island::elements(&parts[1])? {
            let a = island::attrs(&a)?;
            saved.insert(
                a.get("name").ok_or_else(fail)?.clone(),
                a.get("value").ok_or_else(fail)?.clone(),
            );
        }
        let mut actual = island::attrs(host)?;
        let host_attrs = actual
            .iter()
            .map(|(k, v)| (k.as_str(), v.as_str()))
            .collect::<Vec<_>>();
        cem_ml::validation::html::validate_passive_html_attributes(tag, &host_attrs)
            .map_err(|_| fail())?;
        actual.remove("data-cem-render-scope");
        if actual != saved {
            return Err(fail());
        }
        let mut payload_styles = stylesheets::PayloadStyles::default();
        let declaration = self.declaration_nodes.get(tag).copied();
        let shared_scope = declaration
            .map(stylesheets::declaration_scope)
            .transpose()?
            .flatten();
        if let Some(scope) = &shared_scope {
            if actual.get("scope") != Some(scope) {
                return Err(fail());
            }
        }
        let style_context = actual.remove("data-cem-css-context");
        let mut payload_controls = Vec::new();
        if source_payload.is_none() {
            passive_nodes(
                &payload,
                c,
                (explicit && declaration.is_some()).then_some(&mut payload_styles),
                Some(&mut payload_controls),
                Some(&self.registry),
            )?;
        }
        let mut payload_authors = None;
        let mut parent_attributes = None;
        let under_form = parent.as_ref().is_some_and(|parent| parent.under_form);
        if let Some(mut parent) = parent {
            if !parent.attributes.contains_key("scope") {
                if let Some(scope) = &shared_scope {
                    parent.attributes.insert("scope".into(), scope.clone());
                }
            }
            parent_attributes = Some(parent.attributes);
            let mut expected_payload = parent.payload;
            if explicit {
                let [RenderPlanNode::Element {
                    tag,
                    attributes,
                    children,
                    ..
                }] = expected_payload
                else {
                    return Err(fail());
                };
                if tag != "template" {
                    return Err(fail());
                }
                let mut attributes = plan_attributes(attributes)?;
                if source_payload.is_some() {
                    if attributes
                        .get("type")
                        .and_then(|kind| canonical_cem_payload_type(kind))
                        != Some("text/cem-ml")
                    {
                        return Err(fail());
                    }
                    attributes.insert("type".into(), "text/cem-ml".into());
                    if attributes != island::attrs(&payload[0])? {
                        return Err(fail());
                    }
                    Comparison::default().compare(
                        children,
                        &island::children(&payload[0])?,
                        depth,
                        c,
                        None,
                    )?;
                } else {
                    if !(attributes.is_empty()
                        || attributes == BTreeMap::from([("type".into(), "text/html".into())]))
                    {
                        return Err(fail());
                    }
                    expected_payload = children;
                }
            }
            if source_payload.is_none() {
                let mut authors = BTreeMap::new();
                Comparison {
                    controls: Some(parent.controls),
                    payload: Some(&mut authors),
                    allow_style: explicit,
                    payload_registry: Some(&self.registry),
                    ..Default::default()
                }.compare(expected_payload, &payload, depth, c, None)?;
                if authors.len() != payload_controls.len() {
                    return Err(fail());
                }
                payload_authors = Some(authors);
            }
        }
        let starts = children
            .iter()
            .enumerate()
            .filter(|(_, i)| marker(i, "cem-render-start"))
            .map(|(i, _)| i)
            .collect::<Vec<_>>();
        let ends = children
            .iter()
            .enumerate()
            .filter(|(_, i)| marker(i, "cem-render-end"))
            .map(|(i, _)| i)
            .collect::<Vec<_>>();
        let ([start], [end]) = (starts.as_slice(), ends.as_slice()) else {
            return Err(fail());
        };
        if start <= ti || end <= start || !children[*ti + 1..*start].iter().all(whitespace) {
            return Err(fail());
        }
        let output = &children[*start + 1..*end];
        let instance_stylesheets = payload_styles.verify(
            &instance_id,
            &children[*end + 1..],
            stylesheet_manifest.as_deref(),
            &mut self.stylesheet_reads,
            c,
        )?;
        let options = CompileTemplateOptions {
            host_bindings: data.bindings.keys().cloned().collect(),
            source_uri: Some("cem-resume:declaration".into()),
            ..Default::default()
        };
        let declaration_attributes = declaration.map(island::attrs).transpose()?.unwrap_or_default();
        let manifest = declaration_attributes.get(crate::ssr_modules::MODULES_ATTRIBUTE);
        let artifact = if let Some(raw) = manifest {
            let node = crate::eval::retained_cem_node(host).ok_or_else(fail)?;
            let owner = node.owner();
            let declaration_source = declaration_attributes.get(crate::ssr_browser_resources::DECLARATION_ATTRIBUTE)
                .map(|raw| serde_json::from_str::<SourceReceipt>(raw).map_err(|_| fail()))
                .transpose()?;
            let document_base = owner.base_uri().ok_or_else(fail)?;
            let base = declaration_source.as_ref().map_or(document_base, |receipt| receipt.url.as_str());
            let document_frame = verify_document_map(
                &declaration_attributes, document_base, &self.module_reads, &mut self.used_modules,
            )?;
            verify_template_modules(source, base, raw, &options, document_frame.as_ref(),
                &self.module_reads, &mut self.used_modules)?
        } else {
            if crate::declaration_artifact::has_external_template_imports(source, "cem-resume:declaration") {
                return Err("cem.ssr.resume_template_import_receipt_missing".into());
            }
            compile_template(source, &options)
        };
        if (manifest.is_none() && artifact.module_map.is_some())
            || artifact.requires_legacy_runtime_resources()
            || artifact
                .diagnostics
                .iter()
                .any(|d| d.severity.is_hard_violation())
        {
            return Err(fail());
        }
        let reflected_defaults: BTreeMap<_, _> = crate::render::reflected_attribute_defaults(&artifact)
            .map(|update| (update.name, update.value)).collect();
        if let Some(mut expected) = parent_attributes {
            for (name, value) in &reflected_defaults {
                expected.entry(name.clone()).or_insert_with(|| value.clone());
            }
            if expected != actual {
                return Err(fail());
            }
        }
        if !self.declaration_contexts.contains_key(tag) {
            let context = stylesheets::verify_declaration(
                declaration, tag, shared_scope.as_deref(), &artifact, &mut self.stylesheet_reads, c,
            )?;
            self.declaration_contexts.insert(tag.into(), context);
        }
        if self.declaration_contexts[tag] != style_context {
            return Err(fail());
        }
        let styled = instance_stylesheets || !artifact.stylesheets.is_empty();
        let defaults = crate::render::canonical_slice_defaults(&artifact).map_err(|_| fail())?;
        let entries = island::elements(&parts[4])?;
        if entries.len() != defaults.len()
            || entries.iter().any(|entry| {
                let Ok(attrs) = island::attrs(entry) else {
                    return true;
                };
                let Some(name) = attrs.get("name") else {
                    return true;
                };
                let actual = data.bindings.get(name).and_then(|stream| {
                    let [value] = stream.items.as_slice() else {
                        return None;
                    };
                    value.atom()
                });
                defaults.get(name).map(|(value, _)| value) != actual.as_ref()
            })
        {
            return Err(fail());
        }
        let mut stateful = !defaults.is_empty() || !payload_controls.is_empty();
        let native_sort = declaration.map(island::attrs).transpose()?
            .is_some_and(|attrs| attrs.get("capability").is_some_and(|value| value == "native-sort-action"));
        let author = Rc::new(controls::Author { id: instance_id.clone(), defaults, native_sort });
        let payload_authors = match payload_authors {
            Some(authors) => authors,
            None => controls::admit_payload(payload_controls, &author)?,
        };
        let version = fields.get("declarationVersion").cloned();
        let plan =
            render_compiled_template_with_control(&artifact, &data, c, ROOT_EXECUTION_SCOPE_ID);
        if plan
            .diagnostics
            .iter()
            .any(|d| d.severity.is_hard_violation())
        {
            return Err(fail());
        }
        let mut origins = VecDeque::new();
        let mut plan = project_render_plan_with_origins(
            &plan,
            &island::LIMITS,
            c,
            |tag, namespace, origin| {
                if namespace.is_none_or(|ns| ns == HTML_NAMESPACE_URI) && controls::is_form_tag(tag) {
                    origins.push_back(origin.and_then(crate::render::dom_origin_key));
                }
            },
        )
        .map_err(|_| fail())?;
        crate::ssr_render::consume_render_keys(&mut plan.nodes).map_err(|_| fail())?;
        crate::ssr_css::strip_sources(&mut plan.nodes, &payload_styles.maps);
        crate::ssr_render::normalize_ssr_text(&mut plan.nodes);
        crate::ssr_render::admit_output_mode(&mut plan.nodes, false, Some(&self.registry))
            .map_err(|_| fail())?;
        let mut pending: Vec<_> = plan.nodes.iter().collect();
        while let Some(node) = pending.pop() {
            if let RenderPlanNode::Element {
                tag,
                namespace,
                attributes,
                children,
                ..
            } = node
            {
                if namespace.as_deref() == Some(HTML_NAMESPACE_URI)
                    && !profile_tag(tag)
                    && !self.registry.contains(tag)
                {
                    return Err(fail());
                }
                if namespace.as_deref() == Some(HTML_NAMESPACE_URI) {
                    if controls::is_form_tag(tag) {
                        stateful = true;
                    } else {
                        controls::admit(tag, attributes, &author.defaults)?;
                    }
                }
                if !self.registry.contains(tag) {
                    pending.extend(children);
                }
            }
        }
        if stateful && source_payload.is_some() {
            return Err(fail());
        }
        if !version
            .as_deref()
            .is_some_and(|v| versions_compatible(v, current_version))
        {
            if stateful || styled || source_payload.is_some() || !self.registry.is_empty() {
                return Err(fail());
            }
            passive_nodes(output, c, None, None, None)?;
            self.participants.push(NativeSsrResume {
                decision: ResumeDecision::RenderOnLoad,
                instance_id,
                declaration_version: version,
                source_key,
                instance_stylesheets,
                stateful,
                reflected_defaults: BTreeMap::new(),
                controls: vec![],
            });
            return Ok(());
        }
        for a in &plan.host_attribute_updates {
            if actual.get(&a.name) != Some(&a.value) {
                return Err(fail());
            }
        }
        if !plan
            .nodes
            .iter()
            .any(|n| matches!(n, RenderPlanNode::Element { .. }))
        {
            return Err(fail());
        }
        let index = self.participants.len();
        self.participants.push(NativeSsrResume {
            decision: ResumeDecision::Adopt,
            instance_id,
            declaration_version: version,
            source_key,
            instance_stylesheets,
            stateful,
            reflected_defaults,
            controls: vec![],
        });
        let mut controls = controls::Projection { author, payload_authors, origins, proofs: vec![] };
        Comparison {
            group: Some(self),
            controls: Some(&mut controls),
            under_form,
            ..Default::default()
        }.compare(&plan.nodes, output, depth, c, None)?;
        if !controls.origins.is_empty() {
            return Err(fail());
        }
        self.participants[index].controls = controls.proofs;
        Ok(())
    }
}

fn plan_attributes(attributes: &[RenderPlanAttribute]) -> Result<BTreeMap<String, String>, String> {
    let mut result = BTreeMap::new();
    for attribute in attributes {
        if attribute.namespace.as_deref() == Some("http://www.w3.org/2000/xmlns/") {
            continue;
        }
        if attribute
            .namespace
            .as_deref()
            .is_some_and(|s| !s.is_empty())
            || result
                .insert(attribute.name.clone(), attribute.value.clone())
                .is_some()
        {
            return Err(fail());
        }
    }
    Ok(result)
}
#[derive(Default)]
struct Comparison<'a, 'b> {
    group: Option<&'a mut Group<'b>>,
    controls: Option<&'a mut controls::Projection>,
    payload: Option<&'a mut controls::PayloadAuthors>,
    allow_style: bool,
    payload_registry: Option<&'a BTreeSet<String>>,
    under_form: bool,
}

impl Comparison<'_, '_> {
    fn compare(
        &mut self,
        expected: &[RenderPlanNode],
        actual: &[Item],
        depth: usize,
        c: &OperationControl,
        form: Option<&str>,
    ) -> Result<(), String> {
        c.check_scope(ROOT_EXECUTION_SCOPE_ID).map_err(|_| fail())?;
        if depth > 64 {
            return Err(fail());
        }
        let (mut e, mut a) = (0, 0);
        while e < expected.len() || a < actual.len() {
            let mut et = String::new();
            while let Some(RenderPlanNode::Text { text, .. }) = expected.get(e) {
                et.push_str(text);
                e += 1;
            }
            let mut at = String::new();
            while actual
                .get(a)
                .is_some_and(|i| matches!(kind(i).as_deref(), Some("text" | "whitespace")))
            {
                at.push_str(&text(&actual[a])?);
                a += 1;
            }
            if et != at {
                return Err(fail());
            }
            if e == expected.len() && a == actual.len() {
                break;
            }
            let item = actual.get(a).ok_or_else(fail)?;
            match expected.get(e).ok_or_else(fail)? {
                RenderPlanNode::Element {
                    tag,
                    namespace,
                    attributes,
                    children,
                    ..
                } => {
                    let namespace = namespace
                        .as_deref()
                        .filter(|s| !s.is_empty())
                        .unwrap_or(HTML_NAMESPACE_URI);
                    if !island::is_element(item, tag, namespace) {
                        return Err(fail());
                    }
                    if namespace != HTML_NAMESPACE_URI {
                        island::payload::validate_foreign(item, namespace, tag)?;
                        compare_foreign_attributes(attributes, item)?;
                        Self::default().compare(
                            children,
                            &island::children(item)?,
                            depth + 1,
                            c,
                            None,
                        )?;
                    } else if tag.contains('-') && self.payload_registry.is_none() {
                        let group = self.group.as_deref_mut().ok_or_else(fail)?;
                        let (version, source) =
                            *group.declarations.get(tag.as_str()).ok_or_else(fail)?;
                        let input = ParentInput {
                            attributes: plan_attributes(attributes)?,
                            payload: children,
                            controls: self.controls.as_deref_mut().ok_or_else(fail)?,
                            under_form: self.under_form || form.is_some(),
                        };
                        group.admit_member(item, tag, version, source, Some(input), depth + 1, c)?;
                    } else {
                        let attributes = plan_attributes(attributes)?;
                        if (!profile_tag(tag) && !self.payload_registry.is_some_and(|registry|
                            tag == "template" || registry.contains(tag)))
                            || (tag == "style" && !self.allow_style)
                            || attributes != island::attrs(item)?
                        {
                            return Err(fail());
                        }
                        let mut owned_form = None;
                        if controls::is_form_tag(tag) {
                            let controls = self.controls.as_deref_mut().ok_or_else(fail)?;
                            let (origin, author) = controls.take_author()?;
                            controls::admit_attributes(tag, &attributes, &author.defaults,
                                origin.is_none() && author.native_sort)?;
                            let key = controls::capture_key(item)?;
                            if let Some(payload) = self.payload.as_deref_mut() {
                                if payload.insert(key, author).is_some() {
                                    return Err(fail());
                                }
                            } else if !matches!(tag.as_str(), "option" | "optgroup") {
                                if self.under_form || tag == "form" && form.is_some() {
                                    return Err(fail());
                                }
                                if tag == "form" {
                                    owned_form = Some(key.clone());
                                }
                                let slice_owner = attributes.contains_key("slice").then(|| author.id.clone());
                                controls.proofs.push(controls::ControlProof {
                                    source_key: key,
                                    form_key: form.map(str::to_owned),
                                    payload_key: origin.filter(|_| slice_owner.is_some()),
                                    slice_owner,
                                });
                            }
                        }
                        self.compare(
                            children,
                            &island::children(item)?,
                            depth + 1,
                            c,
                            owned_form.as_deref().or(form),
                        )?;
                    }
                }
                RenderPlanNode::Comment { text: expected, .. }
                    if kind(item).as_deref() == Some("comment")
                        && text(item).as_deref() == Ok(expected.as_str()) => {}
                _ => return Err(fail()),
            }
            e += 1;
            a += 1;
        }
        Ok(())
    }
}

fn compare_foreign_attributes(
    expected: &[RenderPlanAttribute],
    actual: &Item,
) -> Result<(), String> {
    const XMLNS: &str = "http://www.w3.org/2000/xmlns/";
    let mut attributes = BTreeMap::new();
    for attr in expected {
        let namespace = attr.namespace.as_deref().unwrap_or_default();
        if namespace != XMLNS
            && attributes
                .insert(
                    (namespace.to_owned(), attr.name.clone()),
                    attr.value.clone(),
                )
                .is_some()
        {
            return Err(fail());
        }
    }
    let mut actual = island::expanded_attrs(actual)?;
    actual.retain(|(namespace, _), _| namespace != XMLNS);
    (attributes == actual).then_some(()).ok_or_else(fail)
}

fn passive_nodes(
    roots: &[Item],
    c: &OperationControl,
    mut styles: Option<&mut stylesheets::PayloadStyles>,
    mut form_controls: Option<&mut Vec<Item>>,
    registry: Option<&BTreeSet<String>>,
) -> Result<(), String> {
    let mut pending = roots.iter().rev().cloned().map(|node| (node, false)).collect::<Vec<_>>();
    while let Some((node, nested_envelope)) = pending.pop() {
        c.check_scope(ROOT_EXECUTION_SCOPE_ID).map_err(|_| fail())?;
        match kind(&node).as_deref() {
            Some("element") => {
                let tag = island::field(&node, "name").ok_or_else(fail)?;
                let namespace = island::field(&node, "namespace").ok_or_else(fail)?;
                let children = island::children(&node)?;
                if namespace != HTML_NAMESPACE_URI {
                    island::payload::validate_foreign(&node, &namespace, &tag)?;
                    pending.extend(children.into_iter().rev().map(|child| (child, false)));
                    continue;
                }
                if island::is_element(&node, "style", HTML_NAMESPACE_URI) {
                    styles.as_deref_mut().ok_or_else(fail)?.push(&node)?;
                    continue;
                }
                let registered = registry.is_some_and(|registry| registry.contains(&tag));
                let envelope = tag == "template" && nested_envelope;
                if (!profile_tag(&tag) && !registered && !envelope)
                    || !island::is_element(&node, &tag, HTML_NAMESPACE_URI)
                {
                    return Err(fail());
                }
                let attributes = island::attrs(&node)?;
                let pairs = attributes.iter().map(|(key, value)| (key.as_str(), value.as_str())).collect::<Vec<_>>();
                if registered {
                    cem_ml::validation::html::validate_passive_html_attributes(&tag, &pairs).map_err(|_| fail())?;
                } else {
                    if envelope && !(attributes.is_empty() || attributes == BTreeMap::from([("type".into(), "text/html".into())])) {
                        return Err(fail());
                    }
                    cem_ml::validation::html::validate_passive_html_projection(&tag, &pairs).map_err(|_| fail())?;
                }
                if controls::is_form_tag(&tag) {
                    form_controls.as_deref_mut().ok_or_else(fail)?.push(node.clone());
                }
                let sole_envelope = registered && children.iter().filter(|child| !whitespace(child)).count() == 1;
                pending.extend(children.into_iter().rev().map(|child| (child, sole_envelope)));
            }
            Some("text" | "whitespace" | "comment") => {}
            _ => return Err(fail()),
        }
    }
    Ok(())
}

fn profile_tag(tag: &str) -> bool {
    !tag.contains('-') && !matches!(tag, "template" | "slice")
}
