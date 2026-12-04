//! Native lifecycle for the v1 retained message catalogs.
use cem_ml::{
    import::resource_catalog::ResourceCatalog, runtime_admission,
    runtime_inventory::{NativeRegistry, RegistryInventory}, runtime_memory,
};
use std::collections::BTreeMap;
use wasm_bindgen::prelude::*;

thread_local! {
    static CATALOGS: NativeRegistry<BTreeMap<u32, ResourceCatalog>> = const { NativeRegistry::new(BTreeMap::new()) };
}

#[wasm_bindgen(js_name = "importResourceCatalogV1")]
pub fn import(
    bytes: &[u8],
    mime: &str,
    uri: &str,
    lang: &str,
    mapping: &str,
) -> Result<u32, JsValue> {
    let _permit = runtime_admission::admit(false).map_err(JsValue::from_str)?;
    let _memory =
        runtime_memory::admit_input(bytes.len()).map_err(|error| JsValue::from_str(error.0))?;
    if mapping.len() > 4096 || uri.len() > 4096 || lang.len() > 128 {
        return Err(JsValue::from_str("cem.locale.catalog-limit"));
    }
    let mapping = serde_json::from_str(mapping)
        .map_err(|_| JsValue::from_str("cem.locale.invalid-mapping"))?;
    let catalog =
        ResourceCatalog::import(bytes, mime, uri, lang, &mapping).map_err(JsValue::from_str)?;
    let id = super::values::next_id().map_err(|error| JsValue::from_str(&error))?;
    CATALOGS.with(|catalogs| catalogs.borrow_mut().insert(id, catalog));
    Ok(id)
}

#[wasm_bindgen(js_name = "validateResourceTranslationV1")]
pub fn validate(id: u32, base: u32) -> Result<(), JsValue> {
    let _permit = runtime_admission::admit(false).map_err(JsValue::from_str)?;
    CATALOGS.with(|catalogs| {
        let catalogs = catalogs.borrow();
        let catalog = catalogs.get(&id).ok_or_else(unknown)?;
        let base = catalogs.get(&base).ok_or_else(unknown)?;
        catalog
            .validate_translation(base)
            .map_err(JsValue::from_str)
    })
}

#[wasm_bindgen(js_name = "projectResourceMessageV1")]
pub fn project(id: u32, key: &str, branch: &str) -> Result<String, JsValue> {
    let _permit = runtime_admission::admit(false).map_err(JsValue::from_str)?;
    CATALOGS.with(|catalogs| {
        let catalogs = catalogs.borrow();
        let catalog = catalogs.get(&id).ok_or_else(unknown)?;
        // One selected message crosses this projection boundary.
        serde_json::to_string(&catalog.message(key, branch))
            .map_err(|_| JsValue::from_str("cem.locale.projection"))
    })
}

fn unknown() -> JsValue {
    JsValue::from_str("cem.locale.unknown-catalog")
}

#[wasm_bindgen(js_name = "disposeResourceCatalogV1")]
pub fn dispose(id: u32) -> bool {
    let Ok(_permit) = runtime_admission::admit(true) else {
        return false;
    };
    CATALOGS.with(|catalogs| catalogs.borrow_mut().remove(&id).is_some())
}

pub(super) fn inventory() -> RegistryInventory {
    RegistryInventory::new(
        "resource-catalogs",
        CATALOGS.with(|catalogs| catalogs.borrow().len() as u64),
        0,
    )
}
