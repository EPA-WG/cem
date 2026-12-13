//! Portable value artifacts cross the worker boundary; handles stay WASM-local.
use super::*;
use crate::eval::{
    output::output_attribute,
    portable::{decode_values, encode_values_with_control},
    ItemStream,
};
use cem_ml::value::artifact::CemValueArtifactLimits;
use std::collections::BTreeMap;
use crate::api::reference_transport::RetainedReferenceSource;

struct RetainedInput {
    values: ItemStream,
    // Query results retain executable source capture until their handle is disposed.
    source: Option<RetainedReferenceSource>,
}

thread_local! {
    static DOM_CAPTURES: RefCell<BTreeMap<u32, (cem_ml::import::dom::DomCapture, Option<cem_ml::runtime_memory::RuntimeMemoryPermit>, usize)>> = const { RefCell::new(BTreeMap::new()) };
    static INPUTS: RefCell<BTreeMap<u32, RetainedInput>> = const { RefCell::new(BTreeMap::new()) };
    static SOURCES: RefCell<BTreeMap<u32, RetainedReferenceSource>> = const { RefCell::new(BTreeMap::new()) };
    // Only the immediately preceding render can be taken. Ignored results never
    // accumulate retained output artifacts.
    static OUTPUT: RefCell<Option<(u32, Vec<u8>)>> = const { RefCell::new(None) };
    static NEXT: RefCell<u32> = const { RefCell::new(0) };
}
pub(super) fn next_id() -> Result<u32, String> {
    NEXT.with(|next| {
        let mut next = next.borrow_mut();
        *next = next
            .checked_add(1)
            .ok_or("Native value handle space exhausted")?;
        Ok(*next)
    })
}

/// Explicit control-value boundary: preserve UTF-16 until native validation.
#[wasm_bindgen(js_name = "encodeNativeStringSequence")]
pub fn encode_string_sequence(units: &[u16], lengths: &[u32], limits_json: &str) -> Result<Vec<u8>, JsValue> {
    let _native = cem_ml::runtime_admission::admit(false).map_err(JsValue::from_str)?;
    let limits = limits(limits_json).map_err(|e| JsValue::from_str(&e))?;
    let input_bytes = units.len().checked_mul(2).and_then(|n| lengths.len().checked_mul(4).and_then(|m| n.checked_add(m)))
        .ok_or_else(|| JsValue::from_str("Native CEM string capture input overflow"))?;
    let _memory = cem_ml::runtime_memory::admit_input(input_bytes).map_err(|e| JsValue::from_str(e.0))?;
    cem_ml::value::string_sequence::encode_utf16_segments(units, lengths, &limits, &mut || Ok(()))
        .map_err(|e| JsValue::from_str(&e))
}

/// Explicit control-value receiver; graph and wrapper validation remain native.
#[wasm_bindgen(js_name = "decodeNativeStringSequence")]
pub fn decode_string_sequence(bytes: &[u8], index: u32, attribute: Option<String>, limits_json: &str) -> Result<Vec<String>, JsValue> {
    let _native = cem_ml::runtime_admission::admit(false).map_err(JsValue::from_str)?;
    let _memory = cem_ml::runtime_memory::admit_input(bytes.len()).map_err(|e| JsValue::from_str(e.0))?;
    let limits = limits(limits_json).map_err(|e| JsValue::from_str(&e))?;
    cem_ml::value::string_sequence::decode_strings(bytes, index as usize, attribute.as_deref(), &limits, &mut || Ok(()))
        .map_err(|e| JsValue::from_str(&e))
}

#[wasm_bindgen(js_name = "importNativeValueArtifact")]
pub fn import(bytes: &[u8], limits_json: &str) -> Result<u32, JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    let _memory = cem_ml::runtime_memory::admit_input(bytes.len()).map_err(|error|JsValue::from_str(error.0))?;
    let limits: CemValueArtifactLimits =
        serde_json::from_str(limits_json).map_err(|e| JsValue::from_str(&e.to_string()))?;
    let values = decode_values(bytes, &limits).map_err(|e| JsValue::from_str(&e))?;
    let id = next_id().map_err(|e| JsValue::from_str(&e))?;
    INPUTS.with(|inputs| inputs.borrow_mut().insert(id, RetainedInput { values, source: None }));
    Ok(id)
}

#[wasm_bindgen(js_name = "disposeNativeValueArtifact")]
pub fn dispose(id: u32) -> bool {
    let _native = match cem_ml::runtime_admission::admit(true) { Ok(permit) => permit, Err(_error) => return false };
    INPUTS.with(|inputs| inputs.borrow_mut().remove(&id).is_some())
}

#[wasm_bindgen(js_name = "takeRenderValueArtifact")]
pub fn take(id: u32) -> Result<Vec<u8>, JsValue> {
    let _native = match cem_ml::runtime_admission::admit(true) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    OUTPUT.with(|output| {
        let mut output = output.borrow_mut();
        if output.as_ref().is_some_and(|(retained, _)| *retained == id) {
            Ok(output.take().expect("checked output").1)
        } else {
            Err(JsValue::from_str(
                "Native render value artifact is no longer retained",
            ))
        }
    })
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Binding {
    name: String,
    artifact_id: u32,
    index: usize,
    #[serde(default)]
    target: Option<String>,
    #[serde(default)]
    attribute: Option<String>,
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct LiveSuggestionsBinding {
    session_id: u32,
    publication: String,
}
#[derive(serde::Deserialize)]
#[serde(untagged)]
enum FrameBinding {
    Materialized(Binding),
    Suggestions(LiveSuggestionsBinding),
}

pub(super) fn bind(data: &mut TemplateData, bindings_json: &str) -> Result<(), String> {
    if bindings_json.len() > 128 * 1024 {
        return Err("Native value binding metadata limit exceeded".into());
    }
    let bindings: Vec<FrameBinding> = serde_json::from_str(bindings_json).map_err(|e| e.to_string())?;
    let mut live = None;
    let mut names = std::collections::BTreeSet::new();
    for binding in bindings {
        let binding = match binding {
            FrameBinding::Materialized(binding) => binding,
            FrameBinding::Suggestions(binding) => {
                if live.replace(binding).is_some() {
                    return Err("A consumer frame admits only one live suggestions owner".into());
                }
                continue;
            }
        };
        if !names.insert((binding.target.as_deref().unwrap_or("attribute").to_owned(), binding.name.clone())) {
            return Err("Duplicate native attribute binding".into());
        }
        let value = INPUTS
            .with(|inputs| {
                inputs
                    .borrow()
                    .get(&binding.artifact_id)
                    .and_then(|input| input.values.items.get(binding.index))
                    .cloned()
            })
            .ok_or("Unknown native value artifact or root index")?;
        match binding.target.as_deref().unwrap_or("attribute") {
            "payload" if binding.name == "payload" && binding.index == 0 && binding.attribute.is_none() => { data.bind_native_payload(value)?; }
            "slice" => {
                let values = if let Some(name) = binding.attribute {
                    crate::api::native_values::attribute_values(&value, &name)?
                } else { ItemStream::once(value) };
                data.bind_native_slice(&binding.name, values)?;
            }
            "attribute" => {
                crate::api::native_values::attribute_values(&value, &binding.name)?;
                data.bind_native_attribute(value)?;
            }
            _ => return Err("Unknown native value binding target".into()),
        }
    }
    if let Some(binding) = live {
        capability_sessions::bind_publication(data, binding.session_id, &binding.publication)?;
    }
    Ok(())
}

pub(super) fn attribute(
    attribute: &crate::render::RenderPlanAttribute,
    values: &mut ItemStream,
) -> Option<usize> {
    if attribute.contract.is_none()
        && matches!(attribute.value_stream.items.as_slice(),
        [crate::eval::Item::Atomic(crate::eval::AtomValue::String(value))] if value == &attribute.value)
    {
        return None;
    }
    let index = values.items.len();
    values.items.push(output_attribute(attribute.clone()));
    Some(index)
}

pub(super) fn publish(
    values: &ItemStream,
    limits: &CemValueArtifactLimits,
    control: &cem_ml::operation_control::OperationControl,
    scope: cem_ml::operation_control::ExecutionScopeId,
) -> Result<Option<(u32, String)>, String> {
    OUTPUT.with(|output| output.borrow_mut().take());
    if values.items.is_empty() {
        return Ok(None);
    }
    let bytes = encode_values_with_control(values, limits, crate::eval::QueryContextScope(0), control, scope).map_err(|e| e.to_string())?;
    let hash = cem_ml::content_cache::ContentHash::from_blake3(&bytes).header_value();
    let id = next_id()?;
    OUTPUT.with(|output| *output.borrow_mut() = Some((id, bytes)));
    Ok(Some((id, hash)))
}

pub(super) fn limits(input: &str) -> Result<CemValueArtifactLimits, String> {
    if input.is_empty() {
        return Ok(CemValueArtifactLimits::default());
    }
    serde_json::from_str(input).map_err(|e| e.to_string())
}

pub(super) fn clear_output() { OUTPUT.with(|output| output.borrow_mut().take()); }

#[wasm_bindgen(js_name = "importCemDocumentValue")]
pub fn import_document(bytes: &[u8], content_type: &str, uri: &str, limits_json: &str) -> Result<Vec<u8>, JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    let _memory = cem_ml::runtime_memory::admit_input(bytes.len()).map_err(|error|JsValue::from_str(error.0))?;
    let limits = limits(limits_json).map_err(|e| JsValue::from_str(&e))?;
    crate::api::native_values::import_document(bytes, content_type, uri, &limits).map_err(|e| JsValue::from_str(&e))
}

#[wasm_bindgen(js_name = "exportCemJsonValue")]
pub fn export_json(bytes: &[u8], index: usize, attribute: &str, limits_json: &str) -> Result<Option<String>, JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    let limits = limits(limits_json).map_err(|e| JsValue::from_str(&e))?;
    crate::api::native_values::export_json(bytes, index, (!attribute.is_empty()).then_some(attribute), &limits).map_err(|e| JsValue::from_str(&e))
}

// New transport failures are JSON records in the thrown string. Existing
// compatibility exports above keep their historical string errors.
fn transport_error(
    code: &str,
    kind: &str,
    message: impl ToString,
    source: Option<&cem_ml::source_map::SourceMapStack>,
) -> JsValue {
    JsValue::from_str(
        &json!({ "code": code, "kind": kind, "message": message.to_string(), "sourceMap": source })
            .to_string(),
    )
}
fn reload_limits(json: &str) -> Result<cem_ml::ast::reload::ReloadLimits, JsValue> {
    if json.is_empty() {
        return Ok(Default::default());
    }
    serde_json::from_str(json)
        .map_err(|e| transport_error("cem.reference.reload_limits", "InvalidLimits", e, None))
}
fn retained_source(id: u32) -> Result<RetainedReferenceSource, JsValue> {
    SOURCES
        .with(|sources| sources.borrow().get(&id).cloned())
        .ok_or_else(|| {
            transport_error(
                "cem.reference.source_handle",
                "UnknownHandle",
                "Unknown reference source handle",
                None,
            )
        })
}
fn retain_source(source: RetainedReferenceSource) -> Result<u32, JsValue> {
    let id =
        next_id().map_err(|e| transport_error("cem.reference.source_handle", "Limit", e, None))?;
    SOURCES.with(|sources| sources.borrow_mut().insert(id, source));
    Ok(id)
}
#[wasm_bindgen(js_name = "parseReferenceSource")]
pub fn parse_reference_source(
    bytes: &[u8],
    content_type: &str,
    uri: &str,
    limits_json: &str,
) -> Result<u32, JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    let _memory = cem_ml::runtime_memory::admit_input(bytes.len()).map_err(|error|transport_error(error.0, "MemoryPressure", "WASM memory admission refused", None))?;
    let source =
        RetainedReferenceSource::parse(bytes, content_type, uri, reload_limits(limits_json)?)
            .map_err(|e| transport_error("cem.reference.reload", e.kind_name(), &e, None))?;
    retain_source(source)
}
#[wasm_bindgen(js_name = "importReferenceReloadBundle")]
pub fn import_reference_bundle(
    bytes: &[u8],
    primary_source_id: u32,
    limits_json: &str,
) -> Result<u32, JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    let _memory = cem_ml::runtime_memory::admit_input(bytes.len()).map_err(|error|transport_error(error.0, "MemoryPressure", "WASM memory admission refused", None))?;
    let source =
        RetainedReferenceSource::reload(bytes, primary_source_id, reload_limits(limits_json)?)
            .map_err(|e| transport_error("cem.reference.reload", e.kind_name(), &e, None))?;
    retain_source(source)
}
#[wasm_bindgen(js_name = "exportReferenceReloadBundle")]
pub fn export_reference_bundle(id: u32, limits_json: &str) -> Result<Vec<u8>, JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    retained_source(id)?
        .export_bundle(reload_limits(limits_json)?)
        .map_err(|e| transport_error("cem.reference.reload_export", e.kind_name(), &e, None))
}
#[wasm_bindgen(js_name = "inspectReferenceSource")]
pub fn inspect_reference_source(id: u32) -> Result<String, JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    let source = retained_source(id)?;
    Ok(json!({ "sourceUri": source.ingress().source().source_uri(), "primarySourceId": source.ingress().primary_source().0,
        "lexicalReady": source.require_lexical().is_ok(), "pendingDependency": source.require_lexical().err().map(|e| format!("{e:?}")) }).to_string())
}
#[wasm_bindgen(js_name = "disposeReferenceSource")]
pub fn dispose_reference_source(id: u32) -> bool {
    let _native = match cem_ml::runtime_admission::admit(true) { Ok(permit) => permit, Err(_error) => return false };
    SOURCES.with(|sources| sources.borrow_mut().remove(&id).is_some())
}

/// Inert native query ingress. No runtime grant or reference evaluator is inferred.
#[wasm_bindgen(js_name = "queryReferenceSource")]
pub fn query_reference_source(id: u32, expression: &str, query_uri: &str) -> Result<u32, JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    let source = retained_source(id)?;
    let context = crate::api::StandaloneExpressionContext {
        source_uri: Some(query_uri.into()),
        ..Default::default()
    };
    let evaluated = source.evaluate(expression, &context).map_err(|e|
        JsValue::from_str(&json!({ "code": e.code, "kind": "QueryPreparation", "message": e.message, "diagnostics": e.diagnostics }).to_string()))?;
    if let Some(error) = &evaluated.result.error {
        return Err(transport_error(
            "cem.query.execution",
            "ExecutionFailure",
            format!("{error:?}"),
            None,
        ));
    }
    let result_id = next_id().map_err(|e| transport_error("cem.value.handle", "Limit", e, None))?;
    INPUTS.with(|inputs| {
        inputs.borrow_mut().insert(
            result_id,
            RetainedInput {
                values: evaluated.result,
                source: Some(source),
            },
        )
    });
    Ok(result_id)
}
#[wasm_bindgen(js_name = "exportNativeValueArtifact")]
pub fn export_native_value(id: u32, limits_json: &str) -> Result<Vec<u8>, JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    let limits = limits(limits_json)
        .map_err(|e| transport_error("cem.value.limits", "InvalidLimits", e, None))?;
    INPUTS.with(|inputs| {
        let inputs = inputs.borrow();
        let input = inputs.get(&id).ok_or_else(|| {
            transport_error(
                "cem.value.handle",
                "UnknownHandle",
                "Unknown native result handle",
                None,
            )
        })?;
        crate::eval::portable::export_values(&input.values, &limits).map_err(|error| {
            let source_uri = input.source.as_ref().and_then(|retained| {
                let source_id = error.source.as_ref()?.origin()?.source_id;
                retained.ingress().reloaded().sources.iter().find(|source| source.source_id == source_id).map(|source| source.uri.as_str())
            });
            JsValue::from_str(&json!({ "code": error.diagnostic_code(), "kind": format!("{:?}", error.kind), "message": error.message, "sourceMap": error.source, "sourceUri": source_uri }).to_string())
        })
    })
}

thread_local! {
    static VALIDATIONS: RefCell<BTreeMap<u32, crate::api::reference_lifecycle::ReferenceValidationSession>> = const { RefCell::new(BTreeMap::new()) };
}
fn validation_error(message: impl ToString) -> JsValue {
    transport_error(
        "cem.reference.validation",
        "LifecycleFailure",
        message,
        None,
    )
}
#[wasm_bindgen(js_name = "attachReferenceReloadBundle")]
pub fn attach_reference_bundle(id: u32, bytes: &[u8], limits_json: &str) -> Result<(), JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    let limits = reload_limits(limits_json)?;
    SOURCES.with(|sources| {
        let mut sources = sources.borrow_mut();
        sources
            .get_mut(&id)
            .ok_or_else(|| validation_error("Unknown reference source handle"))?
            .attach_bundle(bytes, limits)
            .map_err(|e| transport_error("cem.reference.reload_attach", e.kind_name(), &e, None))
    })
}
#[wasm_bindgen(js_name = "beginReferenceValidationSession")]
pub fn begin_reference_validation(source_id: u32, schema_id: u32) -> Result<u32, JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    let session = crate::api::reference_lifecycle::ReferenceValidationSession::new(
        retained_source(source_id)?,
        retained_source(schema_id)?,
    );
    let id = next_id().map_err(validation_error)?;
    VALIDATIONS.with(|sessions| sessions.borrow_mut().insert(id, session));
    Ok(id)
}
#[wasm_bindgen(js_name = "registerReferenceValidationSource")]
pub fn register_reference_validation_source(
    session_id: u32,
    source_id: u32,
) -> Result<u32, JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    let source = retained_source(source_id)?;
    VALIDATIONS.with(|sessions| {
        let mut sessions = sessions.borrow_mut();
        let session = sessions
            .get_mut(&session_id)
            .ok_or_else(|| validation_error("Unknown validation session"))?;
        u32::try_from(session.add_source(source)).map_err(validation_error)
    })
}
#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct ValidationBinding {
    name: String,
    value_id: u32,
}
#[wasm_bindgen(js_name = "setReferenceValidationContext")]
pub fn set_reference_validation_context(
    session_id: u32,
    source_index: u32,
    ready: bool,
    bindings_json: &str,
) -> Result<(), JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    let context = validation_context(ready, bindings_json)?;
    VALIDATIONS.with(|sessions| {
        sessions
            .borrow_mut()
            .get_mut(&session_id)
            .ok_or_else(|| validation_error("Unknown validation session"))?
            .set_context(source_index as usize, context)
            .map_err(validation_error)
    })
}
#[wasm_bindgen(js_name = "setReferenceValidationPolicyBounds")]
pub fn set_reference_validation_policy(
    session_id: u32,
    source_index: u32,
    max_depth: u32,
    max_work: u32,
) -> Result<(), JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    let limits = cem_ml::schema::reference_traversal::ReferenceTraversalLimits {
        max_depth: max_depth as usize,
        max_work: max_work as usize,
    };
    VALIDATIONS.with(|sessions| {
        sessions
            .borrow_mut()
            .get_mut(&session_id)
            .ok_or_else(|| validation_error("Unknown validation session"))?
            .set_limits(source_index as usize, limits)
            .map_err(validation_error)
    })
}
// Directed authority is a separate host call; binding JSON and bundles cannot grant it.
#[wasm_bindgen(js_name = "allowReferenceValidationCrossing")]
pub fn allow_reference_validation_crossing(
    session_id: u32,
    from: u32,
    to: u32,
) -> Result<(), JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    VALIDATIONS.with(|sessions| {
        sessions
            .borrow_mut()
            .get_mut(&session_id)
            .ok_or_else(|| validation_error("Unknown validation session"))?
            .allow_crossing(from as usize, to as usize)
            .map_err(validation_error)
    })
}
#[wasm_bindgen(js_name = "runReferenceValidationSession")]
pub fn run_reference_validation(session_id: u32) -> Result<String, JsValue> {
    let _native = match cem_ml::runtime_admission::admit(false) { Ok(permit) => permit, Err(error) => return Err(JsValue::from_str(error)) };
    VALIDATIONS.with(|sessions| {
        let sessions = sessions.borrow();
        let report = sessions
            .get(&session_id)
            .ok_or_else(|| validation_error("Unknown validation session"))?
            .run()
            .map_err(validation_error)?;
        // Explicit control report only; no AST records or resolved target arrays.
        serde_json::to_string(&report).map_err(validation_error)
    })
}
#[wasm_bindgen(js_name = "disposeReferenceValidationSession")]
pub fn dispose_reference_validation(session_id: u32) -> bool {
    let _native = match cem_ml::runtime_admission::admit(true) { Ok(permit) => permit, Err(_error) => return false };
    VALIDATIONS.with(|sessions| sessions.borrow_mut().remove(&session_id).is_some())
}

fn validation_context(
    ready: bool,
    bindings_json: &str,
) -> Result<Option<crate::api::StandaloneExpressionContext>, JsValue> {
    if bindings_json.len() > 128 * 1024 {
        return Err(validation_error("Binding metadata limit exceeded"));
    }
    let bindings: Vec<ValidationBinding> =
        serde_json::from_str(bindings_json).map_err(validation_error)?;
    if !ready && !bindings.is_empty() {
        return Err(validation_error("Pending context cannot carry bindings"));
    }
    let mut context = crate::api::StandaloneExpressionContext::default();
    for binding in bindings {
        if context.bindings.contains_key(&binding.name) {
            return Err(validation_error("Duplicate context binding"));
        }
        let values = INPUTS
            .with(|inputs| {
                inputs
                    .borrow()
                    .get(&binding.value_id)
                    .map(|input| input.values.clone())
            })
            .ok_or_else(|| validation_error("Unknown native result handle"))?;
        context = context.with_binding(
            binding.name,
            crate::api::StandaloneExpressionBinding::any(values),
        );
    }
    Ok(ready.then_some(context))
}

mod lifecycle;

mod element_references;
pub(super) use element_references::prepare as prepare_element_references;

mod capability_sessions;

pub(super) fn resource_inventory_entries() -> Vec<cem_ml::runtime_inventory::RegistryInventory> {
    use cem_ml::runtime_inventory::RegistryInventory as Entry;
    let mut entries = vec![Entry::new("native-values", INPUTS.with(|s| s.borrow().len() as u64) + DOM_CAPTURES.with(|s| s.borrow().len() as u64), 0),
 Entry::new("reference-sources", SOURCES.with(|s| s.borrow().len() as u64), 0),
 Entry::new("reference-validations", VALIDATIONS.with(|s| s.borrow().len() as u64), 0),
 Entry::new("render-output", OUTPUT.with(|s| s.borrow().is_some() as u64), 0)];
 entries.extend(lifecycle::resource_inventory_entries()); entries.extend(capability_sessions::resource_inventory_entries()); entries
}

// Native importer sessions are synchronous, bounded and explicitly disposed by
// the DOM adapter. Each primitive observation is mapped by CEM-ML itself.
#[wasm_bindgen(js_name = "beginDomPayloadCapture")]
pub fn begin_dom_capture(uri: &str, document_uri: &str, base_uri: &str, limits_json: &str) -> Result<u32, JsValue> {
    let _native = cem_ml::runtime_admission::admit(false).map_err(JsValue::from_str)?;
    if DOM_CAPTURES.with(|s| s.borrow().len()) >= 16 { return Err(JsValue::from_str("DOM capture session limit exceeded")); }
    let limits = limits(limits_json).map_err(|e| JsValue::from_str(&e))?;
    let capture = cem_ml::import::dom::DomCapture::new(uri, document_uri, base_uri, limits).map_err(|e| JsValue::from_str(&e))?;
    let id = next_id().map_err(|e| JsValue::from_str(&e))?;
    DOM_CAPTURES.with(|s| s.borrow_mut().insert(id, (capture, None, uri.len().saturating_add(document_uri.len()).saturating_add(base_uri.len()))));
    Ok(id)
}
#[wasm_bindgen(js_name = "appendDomPayloadNode")]
pub fn append_dom_node(id: u32, parent: u32, key: &str, kind: &str, namespace: &str, name: &str, value: &str) -> Result<u32, JsValue> {
    let _native = cem_ml::runtime_admission::admit(false).map_err(JsValue::from_str)?;
    let (mut capture, memory, bytes) = DOM_CAPTURES.with(|s| s.borrow_mut().remove(&id)).ok_or_else(||JsValue::from_str("Unknown DOM capture"))?;
    // Replace one workspace reservation; one permit per observed node would
    // incorrectly exhaust the runtime's concurrent-operation admission limit.
    drop(memory);
    let bytes = bytes.saturating_add(key.len()).saturating_add(kind.len()).saturating_add(namespace.len()).saturating_add(name.len()).saturating_add(value.len()).saturating_add(512);
    let memory = cem_ml::runtime_memory::admit_input(bytes).map_err(|e|JsValue::from_str(e.0))?;
    let node = capture.push(parent, key, kind, namespace, name, value).map_err(|e|JsValue::from_str(&e))?;
    DOM_CAPTURES.with(|s| s.borrow_mut().insert(id, (capture, Some(memory), bytes)));
    Ok(node)
}
#[wasm_bindgen(js_name = "finishDomPayloadCapture")]
pub fn finish_dom_capture(id: u32, limits_json: &str) -> Result<Vec<u8>, JsValue> {
    finish_capture(id,limits_json,false)
}
#[wasm_bindgen(js_name = "finishDomLiteralNamespaceCapture")]
pub fn finish_dom_literal_capture(id:u32,limits_json:&str)->Result<Vec<u8>,JsValue> {
    finish_capture(id,limits_json,true)
}
fn finish_capture(id:u32,limits_json:&str,literal:bool)->Result<Vec<u8>,JsValue> {
    let _native = cem_ml::runtime_admission::admit(false).map_err(JsValue::from_str)?;
    let (capture, _memory, _) = DOM_CAPTURES.with(|s| s.borrow_mut().remove(&id)).ok_or_else(||JsValue::from_str("Unknown DOM capture"))?;
    let limits = limits(limits_json).map_err(|e| JsValue::from_str(&e))?;
    let tree = if literal {capture.finish_literal_namespaces()} else {capture.finish()}.map_err(|e|JsValue::from_str(&e))?;
    let value = captured_container(tree)?;
    crate::eval::portable::encode_values(&ItemStream::once(value), &limits).map_err(|e|JsValue::from_str(&e))
}
fn captured_container(tree: std::sync::Arc<cem_ml::parser::tree::RetainedCemTree>) -> Result<crate::eval::Item, JsValue> {
    let children = &tree.node(0).ok_or_else(||JsValue::from_str("Missing DOM capture document"))?.children;
    let [container] = children.as_slice() else { return Err(JsValue::from_str("DOM payload capture requires one container")); };
    crate::eval::RetainedCemNode::new(tree.clone(), *container)
        .map(|node| node.query_item())
        .ok_or_else(||JsValue::from_str("Missing DOM capture container"))
}
#[wasm_bindgen(js_name = "admitCanonicalSsrHost")]
pub fn admit_canonical_ssr_host(
    bytes: &[u8], tag: &str, version: &str, source: &str, nested_json: Option<String>,
    declarations: Option<js_sys::Array>,
) -> Result<String, JsValue> {
    let _native = cem_ml::runtime_admission::admit(false).map_err(JsValue::from_str)?;
    prove_canonical_ssr_host(bytes.len(), |control| {
        let values = decode_ssr_capture(bytes, control)?;
        let [host] = values.items.as_slice() else { return Err(JsValue::from_str("cem.ssr.resume_host")) };
        Ok(host.clone())
    }, tag, version, source, nested_json, declarations, None, None, None)
}

#[wasm_bindgen(js_name = "verifyCanonicalSsrDeclaration")]
pub fn verify_canonical_ssr_declaration(
    receipt: &str, bytes: js_sys::Uint8Array, tag: &str, version: &str, scope: Option<String>,
) -> Result<String, JsValue> {
    let _native = cem_ml::runtime_admission::admit(false).map_err(JsValue::from_str)?;
    if receipt.len() > 8192 || bytes.length() as usize > crate::ssr_browser_resources::MAX_DECLARATION_BYTES
        || tag.len() > 256 || version.len() > 1024 || scope.as_ref().is_some_and(|s| s.len() > 256)
    {
        return Err(JsValue::from_str("cem.ssr.resume_declaration_bounds"));
    }
    let _memory = cem_ml::runtime_memory::admit_input(bytes.length() as usize * 128)
        .map_err(|e| JsValue::from_str(e.0))?;
    crate::ssr_page::external_declaration::verify_browser_declaration(
        receipt, bytes.to_vec(), tag, version, scope.as_deref(),
    ).map_err(|e| JsValue::from_str(&e))
}

#[wasm_bindgen(js_name = "admitCapturedCanonicalSsrHost")]
pub fn admit_captured_canonical_ssr_host(
    id: u32, tag: &str, version: &str, source: &str, nested_json: String,
    declarations: js_sys::Array, payloads: Option<js_sys::Array>, stylesheets: Option<js_sys::Array>,
    modules: Option<js_sys::Array>,
) -> Result<String, JsValue> {
    let _native = cem_ml::runtime_admission::admit(false).map_err(JsValue::from_str)?;
    let (capture, _memory, _) = DOM_CAPTURES.with(|s| s.borrow_mut().remove(&id))
        .ok_or_else(|| JsValue::from_str("Unknown DOM capture"))?;
    prove_canonical_ssr_host(0, |_| {
        captured_container(capture.finish_literal_namespaces().map_err(|e| JsValue::from_str(&e))?)
    }, tag, version, source, Some(nested_json), Some(declarations), payloads, stylesheets, modules)
}

fn decode_ssr_capture(
    bytes: &[u8], control: &cem_ml::operation_control::OperationControl,
) -> Result<ItemStream, JsValue> {
    crate::eval::portable::decode_values_with_control(
        bytes, &crate::instance_island::LIMITS, control, cem_ml::operation_control::ROOT_EXECUTION_SCOPE_ID,
    ).map_err(|e| JsValue::from_str(&e.to_string()))
}

fn prove_canonical_ssr_host(
    host_bytes: usize,
    host: impl FnOnce(&cem_ml::operation_control::OperationControl) -> Result<crate::eval::Item, JsValue>,
    tag: &str, version: &str, source: &str, nested_json: Option<String>,
    declarations: Option<js_sys::Array>,
    payloads: Option<js_sys::Array>,
    stylesheets: Option<js_sys::Array>,
    modules: Option<js_sys::Array>,
) -> Result<String, JsValue> {
    use crate::ssr_browser_resume::{admit, admit_group_with_stylesheet_grants, NestedDeclaration};

    let nested_bytes = nested_json.as_ref().map_or(0, String::len);
    if nested_bytes > 2 * 1024 * 1024 {
        return Err(JsValue::from_str("cem.ssr.resume_declaration_bounds"));
    }
    let mut captures = Vec::new();
    let mut declaration_bytes = 0usize;
    if let Some(declarations) = declarations {
        if declarations.length() > 64 { return Err(JsValue::from_str("cem.ssr.resume_declaration_bounds")); }
        for value in declarations.iter() {
            let capture = value.dyn_into::<js_sys::Uint8Array>()?;
            declaration_bytes = declaration_bytes.saturating_add(capture.length() as usize);
            if declaration_bytes > crate::instance_island::LIMITS.max_bytes {
                return Err(JsValue::from_str("cem.ssr.resume_declaration_bounds"));
            }
            captures.push(capture);
        }
    }
    let mut payload_inputs = std::collections::BTreeMap::new();
    let mut payload_bytes = 0usize;
    if let Some(payloads) = payloads {
        if payloads.length() > 64 {
            return Err(JsValue::from_str("cem.ssr.resume_resource_bounds"));
        }
        for entry in payloads.iter() {
            let entry = entry.dyn_into::<js_sys::Array>()?;
            if entry.length() != 2 {
                return Err(JsValue::from_str("cem.ssr.resume_resource_identity"));
            }
            let key = entry.get(0).as_string().filter(|s| s.len() <= 256)
                .ok_or_else(|| JsValue::from_str("cem.ssr.resume_resource_identity"))?;
            let bytes = entry.get(1).dyn_into::<js_sys::Uint8Array>()?;
            payload_bytes += bytes.length() as usize;
            if bytes.length() as usize > cem_ml::import::element_tree::MAX_CEM_PAYLOAD_SOURCE_BYTES
                || payload_bytes > crate::instance_island::LIMITS.max_bytes
                || payload_inputs.insert(key, bytes).is_some()
            {
                return Err(JsValue::from_str("cem.ssr.resume_resource_bounds"));
            }
        }
    }
    let mut css_inputs = std::collections::BTreeMap::new();
    let mut css_grants = std::collections::BTreeSet::new();
    let mut css_bytes = 0usize;
    if let Some(entries) = stylesheets {
        let fail = || JsValue::from_str("cem.ssr.resume_stylesheet_bounds");
        use crate::ssr_browser_resources::{MAX_STYLESHEET_BYTES, MAX_STYLESHEET_TOTAL_BYTES};
        if entries.length() > 64 { return Err(fail()); }
        for entry in entries.iter() {
            let entry = entry.dyn_into::<js_sys::Array>()?;
            if !matches!(entry.length(), 2 | 3) { return Err(fail()); }
            let url = entry.get(0).as_string().filter(|s| s.len() <= 4096).ok_or_else(fail)?;
            // Only the trusted transport marks an exact URL as granted.
            if entry.length() == 3 {
                if entry.get(2).as_bool() != Some(true) { return Err(fail()); }
                css_grants.insert(url.clone());
            }
            let bytes = entry.get(1).dyn_into::<js_sys::Uint8Array>()?;
            css_bytes = css_bytes.saturating_add(bytes.length() as usize);
            if bytes.length() as usize > MAX_STYLESHEET_BYTES || css_bytes > MAX_STYLESHEET_TOTAL_BYTES
                || css_inputs.insert(url, bytes).is_some() { return Err(fail()); }
        }
    }
    let mut module_inputs = std::collections::BTreeMap::new();
    let mut module_bytes = 0usize;
    if let Some(entries) = modules {
        use crate::ssr_modules::{DOCUMENT_MAP_INPUT, EXTERNAL_MAP_INPUT, MAX_CLOSURE_BYTES, MAX_MODULE_BYTES, MAX_MODULES};
        let fail = || JsValue::from_str("cem.ssr.resume_template_import_bounds");
        if entries.length() as usize > MAX_MODULES + 2 { return Err(fail()); }
        for entry in entries.iter() {
            let entry = entry.dyn_into::<js_sys::Array>()?;
            if entry.length() != 2 { return Err(fail()); }
            let url = entry.get(0).as_string().filter(|s| s.len() <= 4096).ok_or_else(fail)?;
            let bytes = entry.get(1).dyn_into::<js_sys::Uint8Array>()?;
            module_bytes += bytes.length() as usize;
            if bytes.length() as usize > MAX_MODULE_BYTES || module_bytes > MAX_CLOSURE_BYTES + 4096
                || module_inputs.insert(url, bytes).is_some() { return Err(fail()); }
        }
        let map_count = [DOCUMENT_MAP_INPUT, EXTERNAL_MAP_INPUT].into_iter()
            .filter(|key| module_inputs.contains_key(*key)).count();
        let binding_bytes = if module_inputs.contains_key(EXTERNAL_MAP_INPUT) {
            let binding = module_inputs.get(DOCUMENT_MAP_INPUT).ok_or_else(fail)?;
            if binding.length() > 4096 { return Err(fail()); }
            binding.length() as usize
        } else { 0 };
        if module_inputs.len() - map_count > MAX_MODULES || module_bytes - binding_bytes > MAX_CLOSURE_BYTES {
            return Err(fail());
        }
    }
    let input_bytes = [host_bytes, source.len(), tag.len(), version.len(), nested_bytes, declaration_bytes, payload_bytes, css_bytes, module_bytes]
        .into_iter().fold(0usize, usize::saturating_add);
    let _memory = cem_ml::runtime_memory::admit_input(input_bytes).map_err(|e| JsValue::from_str(e.0))?;
    let control = cem_ml::operation_control::OperationControl::default();
    let host = host(&control)?;
    let serialized = if let Some(json) = nested_json {
        let declarations: Vec<NestedDeclaration> = serde_json::from_str(&json)
            .map_err(|_| JsValue::from_str("cem.ssr.resume_declarations"))?;
        let mut nodes = Vec::new();
        for capture in captures {
            let mut captured = decode_ssr_capture(&capture.to_vec(), &control)?.items;
            if captured.len() != 1 { return Err(JsValue::from_str("cem.ssr.resume_declarations")); }
            nodes.push(captured.remove(0));
        }
        let payload_reads = payload_inputs.into_iter().map(|(key, bytes)| (key, bytes.to_vec())).collect();
        let stylesheet_reads = css_inputs.into_iter().map(|(url, bytes)| (url, bytes.to_vec())).collect();
        let module_reads = module_inputs.into_iter().map(|(url, bytes)| (url, bytes.to_vec())).collect();
        let group = admit_group_with_stylesheet_grants(&host, tag, version, source, &declarations, &nodes, payload_reads, stylesheet_reads, &css_grants, module_reads, &control)
            .map_err(|e| JsValue::from_str(&e))?;
        serde_json::to_string(&group)
    } else {
        let host = admit(&host, tag, version, source, &control).map_err(|e| JsValue::from_str(&e))?;
        serde_json::to_string(&host)
    };
    serialized.map_err(|e| JsValue::from_str(&e.to_string()))
}
#[wasm_bindgen(js_name = "disposeDomPayloadCapture")]
pub fn dispose_dom_capture(id: u32) -> bool {
    let Ok(_native) = cem_ml::runtime_admission::admit(true) else { return false; };
    DOM_CAPTURES.with(|s| s.borrow_mut().remove(&id).is_some())
}
