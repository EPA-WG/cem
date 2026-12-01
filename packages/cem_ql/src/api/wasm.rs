//! WASM-callable CEM-QL template render boundary.
//!
//! The Rust render module owns the semantic boundary. This module keeps the
//! browser transport deliberately small: JSON strings cross the JS/WASM edge,
//! and compiled templates live behind opaque handles in WASM memory.

use cem_ml::runtime_inventory::NativeRegistry as RefCell;

use serde_json::{json, Value};
use wasm_bindgen::prelude::*;

use super::json_boundary::{diagnostics_json, evaluate_query_source_json, json_value_to_stream};
use crate::render::{
    compile_template, render_compiled_template,
    CompileTemplateOptions, RenderPlan, RenderPlanNode, TemplateArtifact, TemplateData,
    TemplateModuleClosure,
};
use crate::template_artifact::{
    encode_template_artifact, CompiledTemplateArtifact, PinnedTemplateArtifactContext, TemplateArtifactLoadContext,
    TemplateArtifactSourceMapMode,
};

mod stylesheets;
mod values;
mod localization;
mod xpath_functions;
mod render_reuse;
mod xslt_bundle;

use crate::retained_template::RetainedTemplate;

use crate::template_cache::TemplateCompilationCache;
use cem_ml::dependency_identity::DependencyAdmission;

thread_local! {
    static COMPILATION_CACHE: RefCell<TemplateCompilationCache> = RefCell::new(TemplateCompilationCache::default());
    static ARTIFACTS: RefCell<Vec<Option<RetainedTemplate>>> = const { RefCell::new(Vec::new()) };
}

// Calls are synchronous within a WASM instance. Host async publication still
// checks its current processing owner after returning through this boundary.
fn checked_compile(
    source: &str,
    closure: Option<&TemplateModuleClosure>,
    options: &CompileTemplateOptions,
    mode: TemplateArtifactSourceMapMode,
) -> Result<crate::template_cache::CheckedTemplateCompilation, cem_ml::content_cache::CacheError> {
    COMPILATION_CACHE.with(|cell| {
        let mut cache = cell.borrow_mut();
        let admission = DependencyAdmission {
            owner: "wasm-compilation".into(),
            runtime_generation: cache.stats().runtime_generation,
            revision: 1,
        };
        let request = cache.begin(admission.clone());
        cache.compile(source, closure, options, mode, &request, Some(&admission))
    })
}

/// Counter-only diagnostics; reset invalidates cached binaries, never live handles.
#[wasm_bindgen(js_name = "templateCompilationCacheStats")]
pub fn wasm_template_compilation_cache_stats() -> String {
    COMPILATION_CACHE.with(|cell| {
        let cache = cell.borrow();
        let stats = cache.stats();
        json!({"compilations":cache.compilations(), "hits":stats.hits,"misses":stats.misses,
            "residentEntries":stats.resident_entries,"retainedBytes":stats.retained_bytes,
            "evictions":stats.evictions,"runtimeGeneration":stats.runtime_generation})
        .to_string()
    })
}
#[wasm_bindgen(js_name = "resetTemplateCompilationCache")]
pub fn wasm_reset_template_compilation_cache() -> String {
    let _native = match cem_ml::runtime_admission::admit(true) { Ok(permit) => permit, Err(error) => return cem_ml::runtime_admission::refusal_json(error) };
    COMPILATION_CACHE.with(|cell| match cell.borrow_mut().reset() {
        Ok(()) => "{}".into(),
        Err(error) => error_json(error.code, error.message),
    })
}

/// Returns the `cem_ql` Cargo version embedded in this combined WASM module.
///
/// The linked `cem_ml` dependency owns the common `version` export, so CEM-QL
/// uses an explicit name and both crate identities remain available without a
/// wasm-linker symbol collision.
#[wasm_bindgen(js_name = "cemQlVersion")]
pub fn wasm_version() -> String {
    crate::VERSION.to_owned()
}

// `convertLegacyCustomElementTemplate` is provided by the `cem_ml` crate's own `#[wasm_bindgen]`
// export (`cem_ml::api::wasm`), which is linked into this `cem_ql` WASM module (cem_ql depends on
// cem_ml). The browser loads the cem_ql module and gets the one CEM-owned legacy compiler — no
// re-export needed here (re-exporting would collide on the `js_name`).

#[wasm_bindgen(js_name = "compileTemplate")]
pub fn wasm_compile_template(source: &str, host_bindings_json: &str) -> String {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return cem_ml::runtime_admission::refusal_json(error) };
    let _memory = match cem_ml::runtime_memory::admit_input(source.len().saturating_add(host_bindings_json.len())) { Ok(permit) => permit, Err(error) => return error_json(error.0, "WASM memory admission refused; recovery headroom is reserved") };
    let host_bindings = match parse_host_bindings(host_bindings_json) {
        Ok(bindings) => bindings,
        Err(message) => return error_json("cem.ql.wasm.invalid_host_bindings", message),
    };
    let checked = match checked_compile(source, None, &CompileTemplateOptions {
        host_bindings, ..CompileTemplateOptions::default()
    }, TemplateArtifactSourceMapMode::Dev) { Ok(checked) => checked, Err(error) => return error_json(error.code, error.message) };
    let cache_hit = checked.hit;
    let artifact = checked.artifact;
    let diagnostics = diagnostics_json(&artifact.diagnostics);
    let stylesheets = stylesheets_json(&artifact);
    let module_map = module_map_json(&artifact);
    let legacy_runtime_resources = artifact.requires_legacy_runtime_resources();
    let artifact_id = retain_artifact(artifact);
    json!({
        "artifactId": artifact_id,
        "cacheHit": cache_hit,
        "stylesheets": stylesheets,
        "moduleMap": module_map,
        "legacyRuntimeResources": legacy_runtime_resources,
        "diagnostics": diagnostics
    })
    .to_string()
}

/// Adopt authored DOM CSS sources and retain their native trees in the existing
/// artifact registry. The control payload contains source strings, never an AST.
#[wasm_bindgen(js_name = "adoptDomStylesheets")]
pub fn wasm_adopt_dom_stylesheets(source_json: &str) -> String {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return cem_ml::runtime_admission::refusal_json(error) };
    let _memory = match cem_ml::runtime_memory::admit_input(source_json.len()) { Ok(permit) => permit, Err(error) => return error_json(error.0, "WASM memory admission refused; recovery headroom is reserved") };
    let sources = match stylesheet_sources(source_json) {
        Ok(sources) => sources,
        Err(error) => return error,
    };
    let artifact = crate::render::adopt_dom_stylesheets(&sources);
    let diagnostics = diagnostics_json(&artifact.diagnostics);
    let stylesheets = stylesheets_json(&artifact);
    let artifact_id = retain_artifact(artifact);
    json!({"artifactId": artifact_id, "stylesheets": stylesheets, "diagnostics": diagnostics})
        .to_string()
}

/// Retain inert payload CSS under its persisted instance identity.
#[wasm_bindgen(js_name = "adoptInstanceStylesheets")]
pub fn wasm_adopt_instance_stylesheets(source_json: &str, instance_identity: &str) -> String {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return cem_ml::runtime_admission::refusal_json(error) };
    let _memory = match cem_ml::runtime_memory::admit_input(source_json.len()) { Ok(permit) => permit, Err(error) => return error_json(error.0, "WASM memory admission refused; recovery headroom is reserved") };
    let sources = match stylesheet_sources(source_json) {
        Ok(sources) => sources,
        Err(error) => return error,
    };
    let owner = match RetainedTemplate::new_instance_stylesheets(&sources, instance_identity) {
        Ok(owner) => owner,
        Err(error) => return error_json("cem.ql.stylesheet_instance_invalid", error),
    };
    let diagnostics = diagnostics_json(&owner.artifact().diagnostics);
    let stylesheets = stylesheets_json(owner.artifact());
    let artifact_id = retain_owner(owner);
    json!({"artifactId": artifact_id, "stylesheets": stylesheets, "diagnostics": diagnostics})
        .to_string()
}

fn stylesheet_sources(
    source_json: &str,
) -> Result<Vec<crate::render::DomStylesheetSource>, String> {
    if source_json.len() > cem_ml::import::MAX_DOCUMENT_BYTES {
        return Err(error_json(
            "cem.ql.stylesheet_source_limit",
            "stylesheet source batch exceeds the import byte limit".to_owned(),
        ));
    }
    serde_json::from_str(source_json)
        .map_err(|error| error_json("cem.ql.stylesheet_source_invalid", error.to_string()))
}

/// Inspect static CEMT imports without resolving or loading them. The host uses this to construct
/// the immutable module closure through its scope-aware URL resolver.
#[wasm_bindgen(js_name = "templateModuleImports")]
pub fn wasm_template_module_imports(source: &str, uri: &str) -> String {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return cem_ml::runtime_admission::refusal_json(error) };
    let _memory = match cem_ml::runtime_memory::admit_input(source.len()) { Ok(permit) => permit, Err(error) => return error_json(error.0, "WASM memory admission refused; recovery headroom is reserved") };
    let parsed = cem_ml::transform_template::parse_cem_native_template_module_options(
        cem_ml::transform_template::TransformTemplateModuleParseRequest {
            template: cem_ml::engine::TemplateInput {
                uri: uri.to_owned(),
                bytes: source.as_bytes().to_vec(),
                identity: None,
                root_scope: cem_ml::run_config::ScopeConfig::default(),
            },
        },
    );
    let artifact = compile_template(
        source,
        &CompileTemplateOptions {
            skip_cemt_function_bodies: true,
            ..CompileTemplateOptions::default()
        },
    );
    json!({
        "moduleDeclared": parsed.module_declared,
        "imports": parsed.module_options.imports,
        "maxImportDepth": parsed.module_options.limits.max_import_depth,
        "moduleMap": module_map_json(&artifact),
        "diagnostics": diagnostics_json(&parsed.diagnostics),
    })
    .to_string()
}

/// Compile a resolver-preflighted template-module closure and retain it behind the ordinary
/// compile-once/render-many artifact handle.
#[wasm_bindgen(js_name = "compileTemplateModuleClosure")]
pub fn wasm_compile_template_module_closure(
    source: &str,
    closure_json: &str,
    host_bindings_json: &str,
) -> String {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return cem_ml::runtime_admission::refusal_json(error) };
    let _memory = match cem_ml::runtime_memory::admit_input(source.len().saturating_add(closure_json.len()).saturating_add(host_bindings_json.len())) { Ok(permit) => permit, Err(error) => return error_json(error.0, "WASM memory admission refused; recovery headroom is reserved") };
    let host_bindings = match parse_host_bindings(host_bindings_json) {
        Ok(bindings) => bindings,
        Err(message) => return error_json("cem.ql.wasm.invalid_host_bindings", message),
    };
    let closure = match serde_json::from_str::<TemplateModuleClosure>(closure_json) {
        Ok(closure) => closure,
        Err(error) => {
            return error_json(
                "cem.ql.wasm.invalid_module_closure",
                format!("template module closure is invalid: {error}"),
            )
        }
    };
    let checked = match checked_compile(source, Some(&closure), &CompileTemplateOptions {
        host_bindings, ..CompileTemplateOptions::default()
    }, TemplateArtifactSourceMapMode::Dev) { Ok(checked) => checked, Err(error) => return error_json(error.code, error.message) };
    let cache_hit = checked.hit;
    let artifact = checked.artifact;
    let diagnostics = diagnostics_json(&artifact.diagnostics);
    let stylesheets = stylesheets_json(&artifact);
    let module_map = module_map_json(&artifact);
    let artifact_id = retain_artifact(artifact);
    json!({
        "artifactId": artifact_id,
        "cacheHit": cache_hit,
        "rootUri": &closure.root_uri,
        "rootContentHash": &closure.root_content_hash,
        "resolverPolicyStamp": &closure.resolver_policy_stamp,
        "entrypoint": &closure.entrypoint,
        "parameterContract": &closure.parameter_contract,
        "cemMlVersion": cem_ml::VERSION,
        "cemQlVersion": crate::VERSION,
        "modules": closure.modules.iter().map(|module| json!({
            "alias": &module.alias,
            "parentUri": &module.parent_uri,
            "uri": &module.uri,
            "contentHash": &module.content_hash,
        })).collect::<Vec<_>>(),
        "stylesheets": stylesheets,
        "moduleMap": module_map,
        "diagnostics": diagnostics,
    })
    .to_string()
}

/// Compile a portable binary component-template artifact containing CEM-ML
/// template IR and already-lowered CEM-QL expression IR.
#[wasm_bindgen(js_name = "compileTemplateArtifact")]
pub fn wasm_compile_template_artifact(
    source: &str,
    host_bindings_json: &str,
    source_map_mode: &str,
) -> Result<Vec<u8>, JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    let _memory = cem_ml::runtime_memory::admit_input(source.len().saturating_add(host_bindings_json.len())).map_err(|error|JsValue::from_str(error.0))?;
    let host_bindings =
        parse_host_bindings(host_bindings_json).map_err(|message| JsValue::from_str(&message))?;
    let source_map_mode =
        parse_source_map_mode(source_map_mode).map_err(|message| JsValue::from_str(&message))?;
    let options = CompileTemplateOptions { host_bindings, ..CompileTemplateOptions::default() };
    let mut checked = checked_compile(source, None, &options, source_map_mode)
        .map_err(|error| JsValue::from_str(&error.message))?;
    Ok(encode_template_artifact(source, &options, source_map_mode, &mut checked.artifact).bytes)
}

/// Return the portable registry lookup key without compiling the template.
#[wasm_bindgen(js_name = "templateArtifactPayloadKey")]
pub fn wasm_template_artifact_payload_key(source: &str, source_map_mode: &str) -> String {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return cem_ml::runtime_admission::refusal_json(error) };
    let source_map_mode = match parse_source_map_mode(source_map_mode) {
        Ok(mode) => mode,
        Err(message) => return artifact_error_json("cem.ql.wasm.invalid_source_map_mode", message),
    };
    json!({
        "contentType": "cem-template-artifact",
        "sourceHash": cem_ml::content_cache::ContentHash::from_blake3(source.as_bytes()).header_value(),
        "cemMlVersion": cem_ml::VERSION,
        "cemQlVersion": crate::VERSION,
        "sourceMapMode": source_map_mode.as_str(),
    })
    .to_string()
}

/// Validate and retain binary template IR behind the same opaque handle used
/// by source compilation. `source` participates only through its content hash.
#[wasm_bindgen(js_name = "importTemplateArtifact")]
pub fn wasm_import_template_artifact(
    bytes: &[u8],
    expected_content_hash: &str,
    source: &str,
    host_bindings_json: &str,
    source_map_mode: &str,
) -> String {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return cem_ml::runtime_admission::refusal_json(error) };
    let _memory = match cem_ml::runtime_memory::admit_input(bytes.len().saturating_add(source.len()).saturating_add(host_bindings_json.len())) { Ok(permit) => permit, Err(error) => return error_json(error.0, "WASM memory admission refused; recovery headroom is reserved") };
    let host_bindings = match parse_host_bindings(host_bindings_json) {
        Ok(bindings) => bindings,
        Err(message) => return artifact_error_json("cem.ql.wasm.invalid_host_bindings", message),
    };
    let source_map_mode = match parse_source_map_mode(source_map_mode) {
        Ok(mode) => mode,
        Err(message) => return artifact_error_json("cem.ql.wasm.invalid_source_map_mode", message),
    };
    let artifact = match CompiledTemplateArtifact::from_bytes(bytes.to_vec()) {
        Ok(artifact) => artifact,
        Err(error) => return artifact_error_json(error.code, error.message),
    };
    if !expected_content_hash.is_empty()
        && artifact.content_hash.header_value() != expected_content_hash
    {
        return artifact_error_json(
            "cem.ql.template_artifact_hash_mismatch",
            "component-template artifact bytes do not match the registry content hash",
        );
    }
    let template = match artifact.reload(&TemplateArtifactLoadContext {
        expected_source_hash: Some(cem_ml::content_cache::ContentHash::from_blake3(
            source.as_bytes(),
        )),
        host_bindings,
        source_map_mode,
    }) {
        Ok(template) => template,
        Err(error) => return artifact_error_json(error.code, error.message),
    };
    imported_template_json(artifact, template)
}

/// Deployment-only admission: original source text is neither requested nor
/// inferred from artifact fields. The embedding supplies pinned build metadata.
#[wasm_bindgen(js_name = "importPinnedTemplateArtifact")]
pub fn wasm_import_pinned_template_artifact(bytes: &[u8], context_json: &str) -> String {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return cem_ml::runtime_admission::refusal_json(error) };
    let _memory = match cem_ml::runtime_memory::admit_input(bytes.len().saturating_add(context_json.len())) { Ok(permit) => permit, Err(error) => return error_json(error.0, "WASM memory admission refused; recovery headroom is reserved") };
    let context: PinnedTemplateArtifactContext = match serde_json::from_str(context_json) {
        Ok(context) => context,
        Err(error) => return artifact_error_json("cem.ql.template_artifact_invalid_pin", error.to_string()),
    };
    let artifact = match CompiledTemplateArtifact::from_bytes(bytes.to_vec()) {
        Ok(artifact) => artifact,
        Err(error) => return artifact_error_json(error.code, error.message),
    };
    let template = match artifact.reload_pinned(&context) {
        Ok(template) => template,
        Err(error) => return artifact_error_json(error.code, error.message),
    };
    imported_template_json(artifact, template)
}

#[wasm_bindgen(js_name = "admitDeclarationMetadata")]
pub fn wasm_admit_declaration_metadata(metadata_json: &str, expected_hash: &str) -> String {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return cem_ml::runtime_admission::refusal_json(error) };
    let _memory = match cem_ml::runtime_memory::admit_input(metadata_json.len()) { Ok(permit) => permit, Err(error) => return error_json(error.0, "WASM memory admission refused; recovery headroom is reserved") };
    match crate::declaration_artifact::admit_declaration_metadata(metadata_json, expected_hash) {
        Ok(metadata) => json!({ "metadata": metadata }).to_string(),
        Err(message) => artifact_error_json("cem.declaration_artifact.invalid", message),
    }
}

fn imported_template_json(artifact: CompiledTemplateArtifact, template: TemplateArtifact) -> String {
    let diagnostics = diagnostics_json(&template.diagnostics);
    let stylesheets = stylesheets_json(&template);
    let module_map = module_map_json(&template);
    let artifact_id = retain_artifact(template);
    json!({
        "artifactId": artifact_id,
        "contentHash": artifact.content_hash.header_value(),
        "formatVersion": artifact.identity.artifact_version,
        "stylesheets": stylesheets,
        "moduleMap": module_map,
        "diagnostics": diagnostics,
    })
    .to_string()
}

#[wasm_bindgen(js_name = "renderTemplate")]
pub fn wasm_render_template(artifact_id: u32, data_json: &str) -> String {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return cem_ml::runtime_admission::refusal_json(error) };
    let _memory = match cem_ml::runtime_memory::admit_input(data_json.len()) { Ok(permit) => permit, Err(error) => return error_json(error.0, "WASM memory admission refused; recovery headroom is reserved") };
    let mut data = match parse_template_data(data_json) {
        Ok(data) => data,
        Err(message) => return error_json("cem.ql.wasm.invalid_data", message),
    };
    ARTIFACTS.with(|cell| {
        let artifacts = cell.borrow();
        let Some(Some(artifact)) = artifact_id
            .checked_sub(1)
            .and_then(|index| artifacts.get(index as usize))
        else {
            return error_json(
                "cem.ql.wasm.unknown_artifact",
                format!("template artifact `{artifact_id}` is not registered"),
            );
        };
        data.data_readers = artifact.data_readers().clone();
        plan_json(&render_compiled_template(artifact.artifact(), &data)).to_string()
    })
}

#[wasm_bindgen(js_name = "renderTemplateSource")]
pub fn wasm_render_template_source(source: &str, data_json: &str) -> String {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return cem_ml::runtime_admission::refusal_json(error) };
    let _memory = match cem_ml::runtime_memory::admit_input(source.len().saturating_add(data_json.len())) { Ok(permit) => permit, Err(error) => return error_json(error.0, "WASM memory admission refused; recovery headroom is reserved") };
    let data = match parse_template_data(data_json) {
        Ok(data) => data,
        Err(message) => return error_json("cem.ql.wasm.invalid_data", message),
    };
    let artifact = compile_template(
        source,
        &CompileTemplateOptions {
            host_bindings: data.bindings.keys().cloned().collect(),
            ..CompileTemplateOptions::default()
        },
    );
    plan_json(&render_compiled_template(&artifact, &data)).to_string()
}

#[wasm_bindgen(js_name = "evaluateQuerySource")]
pub fn wasm_evaluate_query_source(source: &str, bindings_json: &str) -> String {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return cem_ml::runtime_admission::refusal_json(error) };
    let _memory = match cem_ml::runtime_memory::admit_input(source.len().saturating_add(bindings_json.len())) { Ok(permit) => permit, Err(error) => return error_json(error.0, "WASM memory admission refused; recovery headroom is reserved") };
    evaluate_query_source_json(source, bindings_json)
}

#[wasm_bindgen(js_name = "disposeTemplate")]
pub fn wasm_dispose_template(artifact_id: u32) -> bool {
    let _native = match cem_ml::runtime_admission::admit(true) { Ok(permit) => permit, Err(_error) => return false };
    ARTIFACTS.with(|cell| {
        let mut artifacts = cell.borrow_mut();
        let Some(slot) = artifact_id
            .checked_sub(1)
            .and_then(|index| artifacts.get_mut(index as usize))
        else {
            return false;
        };
        let existed = slot.is_some();
        *slot = None;
        if existed { render_reuse::reset(); }
        existed
    })
}

fn parse_host_bindings(input: &str) -> Result<Vec<String>, String> {
    if input.trim().is_empty() {
        return Ok(Vec::new());
    }
    let value: Value = serde_json::from_str(input).map_err(|err| err.to_string())?;
    match value {
        Value::Array(items) => items
            .into_iter()
            .map(|item| match item {
                Value::String(name) => Ok(name),
                _ => Err("host bindings must be an array of strings".to_owned()),
            })
            .collect(),
        Value::Object(map) => Ok(map.keys().cloned().collect()),
        _ => Err("host bindings must be an array of strings or an object".to_owned()),
    }
}

fn parse_source_map_mode(input: &str) -> Result<TemplateArtifactSourceMapMode, String> {
    match input {
        "dev" => Ok(TemplateArtifactSourceMapMode::Dev),
        "prod" => Ok(TemplateArtifactSourceMapMode::Prod),
        _ => Err(format!(
            "source-map mode must be `dev` or `prod`, received `{input}`"
        )),
    }
}

fn retain_artifact(artifact: TemplateArtifact) -> u32 {
    retain_owner(RetainedTemplate::new(artifact))
}

fn retain_owner(owner: RetainedTemplate) -> u32 {
    ARTIFACTS.with(|cell| {
        let mut artifacts = cell.borrow_mut();
        artifacts.push(Some(owner));
        artifacts.len() as u32
    })
}

fn parse_template_data(input: &str) -> Result<TemplateData, String> {
    super::parse_template_data(input)
}

fn element_reference_inputs_error(message: impl ToString) -> String {
    values::clear_output();
    json!({ "nodes": [], "hostAttributeUpdates": [], "referenceProjectionComplete": false,
        "referenceProjectionCode": "cem.element_reference.inputs", "referenceProjectionMessage": message.to_string(),
        "diagnostics": [{ "code": "cem.element_reference.inputs", "severity": "error", "message": message.to_string() }] }).to_string()
}

fn plan_json_for_elements(
    plan: &RenderPlan,
    limits: &cem_ml::value::artifact::CemValueArtifactLimits,
    instance: Option<&str>,
    execution: Option<crate::api::element_references::ElementReferenceExecution>,
    profile: crate::render::AriaReferenceProfile,
    suggestions: Option<&crate::suggestions::SuggestionsView>,
) -> Value {
    let Some(instance) = instance else {
        return plan_json_with_suggestions(plan, limits, suggestions);
    };
    let control = cem_ml::operation_control::OperationControl::default();
    let options = crate::render::ElementReferenceExportOptions { aria_profile: profile };
    let projected = if let Some(execution) = execution {
        execution.project_with_options(plan, instance, limits, &control, cem_ml::operation_control::ROOT_EXECUTION_SCOPE_ID, options)
    } else {
        crate::render::project_element_references(plan, instance, limits, &control, cem_ml::operation_control::ROOT_EXECUTION_SCOPE_ID, options)
    };
    match projected {
        Ok(projected) => {
            let mut result = plan_json_with_suggestions(&projected.plan, limits, suggestions);
            result["ariaReferenceProfile"] = json!(projected.aria_profile.identity());
            result["elementPlacementUses"] = serde_json::to_value(projected.placements).expect("placement control metadata");
            if !projected.dom_slice_origins.is_empty() {
                result["domSliceOrigins"] = json!(projected.dom_slice_origins);
            }
            result
        },
        Err(error) => {
            values::clear_output();
            json!({
                "nodes": [],
                "hostAttributeUpdates": [],
                "referenceProjectionComplete": false,
                "referenceProjectionCode": error.code(),
                "referenceProjectionMessage": error.to_string(),
                "diagnostics": diagnostics_json(&error.diagnostics)
            })
        }
    }
}

fn plan_json(plan: &RenderPlan) -> Value {
    plan_json_with_limits(plan, &cem_ml::value::artifact::CemValueArtifactLimits::default())
}
fn plan_json_with_limits(plan: &RenderPlan, limits: &cem_ml::value::artifact::CemValueArtifactLimits) -> Value {
    plan_json_with_suggestions(plan, limits, None)
}
fn plan_json_with_suggestions(plan: &RenderPlan, limits: &cem_ml::value::artifact::CemValueArtifactLimits,
    suggestions: Option<&crate::suggestions::SuggestionsView>) -> Value {
    let control = cem_ml::operation_control::OperationControl::default();
    let scope = cem_ml::operation_control::ROOT_EXECUTION_SCOPE_ID;
    let (plan, placements) = match crate::suggestions::project_suggestion_placements(plan, suggestions, limits) {
        Ok(projected) => projected,
        Err(error) => { values::clear_output(); return json!({ "nodes": [], "referenceProjectionComplete": false,
            "referenceProjectionCode": error.code, "referenceProjectionMessage": error.message,
            "diagnostics": [{ "code": error.code, "severity": "error", "message": error.message, "sourceMap": source_map_json(&error.source) }] }); }
    };
    let host_commit = match crate::instance_island::host_commit::prepare_host_write_control(&plan.host_attribute_updates,&control) {
        Ok(commit)=>commit,
        Err(error)=>return json!({"nodes":[],"hostAttributeUpdates":[],"referenceProjectionComplete":false,"referenceProjectionCode":"cem.host_commit.refused","referenceProjectionMessage":error,"diagnostics":[]}),
    };
    let mut values = crate::eval::ItemStream::empty();
    let nodes = nodes_json(&plan.nodes, &mut values);
    let artifact = match values::publish(&values, limits, &control, scope) {
        Ok(artifact) => artifact,
        Err(error) => return serde_json::from_str(&error_json("cem.value.artifact", error)).expect("error control metadata"),
    };
    json!({
        "nodes": nodes,
        "suggestionPlacements": placements,
        "nativeValueArtifactId": artifact.as_ref().map(|a| a.0),
        "nativeValueContentHash": artifact.as_ref().map(|a| &a.1),
        "hostAttributeCommit": host_commit,
        "hostAttributeUpdates": plan.host_attribute_updates.iter().map(|update| json!({
            "name": update.name,
            "value": update.value,
        })).collect::<Vec<_>>(),
        "diagnostics": diagnostics_json(&plan.diagnostics)
    })
}

fn stylesheets_json(artifact: &TemplateArtifact) -> Value {
    Value::Array(
        artifact
            .stylesheets
            .iter()
            .map(|stylesheet| {
                json!({
                    "css": stylesheet.css(),
                    "scope": stylesheet.scope,
                })
            })
            .collect(),
    )
}

fn module_map_json(artifact: &TemplateArtifact) -> Value {
    artifact
        .module_map
        .as_ref()
        .map_or(Value::Null, |module_map| {
            serde_json::to_value(module_map).expect("template module map serializes as JSON")
        })
}

fn node_json(node: &RenderPlanNode, values: &mut crate::eval::ItemStream) -> Value {
    match node {
        RenderPlanNode::Reference { reference, .. } => Value::Array(nodes_json(&crate::render::expand_reference(reference), values)),
        RenderPlanNode::Element {
            tag,
            namespace,
            qualified_name,
            attributes,
            children,
            source_map,
        } => json!({
            "kind": "element",
            "tag": qualified_name.as_ref().unwrap_or(tag),
            "namespace": namespace,
            "attributes": attributes.iter().map(|attribute| {
                let mut value = json!({
                    "name": attribute.qualified_name.as_ref().unwrap_or(&attribute.name),
                    "nativeValueIndex": values::attribute(attribute, values),
                    "namespace": attribute.namespace,
                    "value": attribute.value,
                    "byteOffset": source_map_offset(&attribute.source_map),
                    "sourceMap": source_map_json(&attribute.source_map)
                });
                if attribute.qualified_name.is_some() {
                    value["namespaceUri"] = json!(attribute.namespace);
                }
                value
            }).collect::<Vec<_>>(),
            "children": nodes_json(children, values),
            "byteOffset": source_map_offset(source_map),
            "sourceMap": source_map_json(source_map)
        }),
        RenderPlanNode::Text { text, source_map } => json!({
            "kind": "text",
            "text": text,
            "byteOffset": source_map_offset(source_map),
            "sourceMap": source_map_json(source_map)
        }),
        RenderPlanNode::Comment { text, source_map } => json!({
            "kind": "comment",
            "text": text,
            "byteOffset": source_map_offset(source_map),
            "sourceMap": source_map_json(source_map)
        }),
        RenderPlanNode::Cdata { text, source_map } => json!({
            "kind": "cdata",
            "text": text,
            "byteOffset": source_map_offset(source_map),
            "sourceMap": source_map_json(source_map)
        }),
        RenderPlanNode::ProcessingInstruction {
            target,
            data,
            source_map,
        } => json!({
            "kind": "processing-instruction",
            "target": target,
            "data": data,
            "byteOffset": source_map_offset(source_map),
            "sourceMap": source_map_json(source_map)
        }),
    }
}

fn nodes_json(nodes: &[RenderPlanNode], values: &mut crate::eval::ItemStream) -> Vec<Value> {
    nodes.iter().flat_map(|node| match node_json(node, values) {
        Value::Array(nodes) => nodes,
        node => vec![node],
    }).collect()
}

/// The current (most specific) frame's absolute byte offset, for host
/// `cem:<offset>` source-frame attributes. `None` when no frame is present.
fn source_map_offset(source_map: &cem_ml::source_map::SourceMapStack) -> Option<u64> {
    use cem_ml::source_map::FrameSpan;
    source_map.current().map(|frame| match &frame.span {
        FrameSpan::Single(range) => range.start,
        FrameSpan::Multi(ranges) => ranges.first().map(|range| range.start).unwrap_or(0),
    })
}

fn source_map_json(source_map: &cem_ml::source_map::SourceMapStack) -> Value {
    serde_json::to_value(source_map).unwrap_or(Value::Null)
}

fn error_json(code: &str, message: impl Into<String>) -> String {
    json!({
        "nodes": [],
        "diagnostics": [{
            "code": code,
            "severity": "error",
            "message": message.into()
        }]
    })
    .to_string()
}

fn artifact_error_json(code: &str, message: impl Into<String>) -> String {
    json!({
        "artifactId": null,
        "diagnostics": [{
            "code": code,
            "severity": "error",
            "message": message.into()
        }]
    })
    .to_string()
}


/// All retained reference roots and reconstructible caches in this linked module.
pub fn resource_inventory_entries() -> Vec<cem_ml::runtime_inventory::RegistryInventory> {
    use cem_ml::runtime_inventory::RegistryInventory as Entry;
    let mut entries = vec![Entry::new("templates", ARTIFACTS.with(|s| s.borrow().iter().filter(|a| a.is_some()).count() as u64), 0),
        COMPILATION_CACHE.with(|s| { let stats = s.borrow().stats(); Entry::new("template-cache", stats.live_leases as u64, stats.resident_entries as u64) })];
    entries.extend(render_reuse::resource_inventory_entries());
    entries.extend(xpath_functions::resource_inventory_entries());
    entries.extend(xslt_bundle::resource_inventory_entries());
    entries.extend(values::resource_inventory_entries());
    entries.push(localization::inventory());
    entries
}

#[cfg(target_arch = "wasm32")]
#[wasm_bindgen::prelude::wasm_bindgen(js_name = "commandNativeResourceInventory")]
pub fn command_native_resource_inventory() -> Result<String, wasm_bindgen::JsValue> {
    let generation = cem_ml::runtime_admission::linked_generation().map_err(JsValue::from_str)?;
    let mut entries = cem_ml::api::wasm::resource_inventory_entries();
    entries.extend(resource_inventory_entries());
    let inventory = generation.complete_inventory(entries)
        .map_err(wasm_bindgen::JsValue::from_str)?;
    serde_json::to_string(&inventory).map_err(|_| wasm_bindgen::JsValue::from_str("cem.runtime.inventory.serialization"))
}

#[cfg(target_arch = "wasm32")]
#[wasm_bindgen::prelude::wasm_bindgen(js_name = "commandNativeMemoryIdentity")]
pub fn command_native_memory_identity() -> wasm_bindgen::JsValue {
    wasm_bindgen::memory()
}


/// Close ordinary native entrypoints in this exact linked memory. Idempotent;
/// existing work and explicit cleanup remain tracked until settlement.
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen::prelude::wasm_bindgen(js_name = "closeCommandNativeAdmission")]
pub fn close_command_native_admission() -> Result<(), JsValue> {
    cem_ml::runtime_admission::close().map_err(JsValue::from_str)
}

/// Atomic native validation of a fresh complete inventory under closed admission.
/// This scalar control record never authorizes replacement or revives handles.
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen::prelude::wasm_bindgen(js_name = "validateCommandNativeClosure")]
pub fn validate_command_native_closure(expected_revision: f64) -> Result<String, JsValue> {
    if !expected_revision.is_finite() || expected_revision < 1.0 || expected_revision.fract() != 0.0 || expected_revision > 9007199254740991.0 {
        return Err(JsValue::from_str("cem.runtime.admission.revision"));
    }
    cem_ml::runtime_admission::ensure_idle_closed().map_err(JsValue::from_str)?;
    let mut entries = cem_ml::api::wasm::resource_inventory_entries();
    entries.extend(resource_inventory_entries());
    let generation = cem_ml::runtime_admission::linked_generation().map_err(JsValue::from_str)?;
    let inventory = generation.complete_inventory(entries).map_err(JsValue::from_str)?;
    let proof = cem_ml::runtime_admission::validate(&inventory, expected_revision as u64).map_err(JsValue::from_str)?;
    serde_json::to_string(&proof).map_err(|_| JsValue::from_str("cem.runtime.admission.serialization"))
}

/// Original native barrier, privately retained by the owning worker transport.
/// Its generated free() drops the permit and restores cleanup after abort.
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen::prelude::wasm_bindgen]
pub struct CommandNativeRetirement {
    permit: cem_ml::runtime_admission::generation::GenerationRetirementPermit,
}
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen::prelude::wasm_bindgen]
impl CommandNativeRetirement {
    #[wasm_bindgen::prelude::wasm_bindgen(js_name = "confirmation")]
    pub fn confirmation(&self) -> Result<String, JsValue> {
        if !self.permit.is_current() { return Err(JsValue::from_str("cem.runtime.retirement.stale")); }
        Ok(serde_json::json!({ "schemaVersion": 1, "frozen": true,
            "inventoryRevision": self.permit.inventory_revision(),
            "frozenRevision": self.permit.frozen_revision(),
            "replacementAllowed": false }).to_string())
    }
}

#[cfg(target_arch = "wasm32")]
#[wasm_bindgen::prelude::wasm_bindgen(js_name = "prepareCommandNativeRetirement")]
pub fn prepare_command_native_retirement(expected_revision: f64) -> Result<CommandNativeRetirement, JsValue> {
    if !expected_revision.is_finite() || expected_revision < 1.0 || expected_revision.fract() != 0.0 || expected_revision > 9007199254740991.0 {
        return Err(JsValue::from_str("cem.runtime.admission.revision"));
    }
    cem_ml::runtime_admission::ensure_idle_closed().map_err(JsValue::from_str)?;
    let mut entries = cem_ml::api::wasm::resource_inventory_entries();
    entries.extend(resource_inventory_entries());
    let generation = cem_ml::runtime_admission::linked_generation().map_err(JsValue::from_str)?;
    let inventory = generation.complete_inventory(entries).map_err(JsValue::from_str)?;
    let permit = cem_ml::runtime_admission::prepare_retirement(&inventory, expected_revision as u64).map_err(JsValue::from_str)?;
    Ok(CommandNativeRetirement { permit })
}
