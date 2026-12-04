use cem_ml::runtime_admission::NativeAdmission;
use cem_ml::runtime_inventory::{
    inventory_revision, RegistryInventory, RuntimeResourceInventory, COMMAND_REGISTRIES,
};

static SERIAL: std::sync::Mutex<()> = std::sync::Mutex::new(());

fn inventory() -> RuntimeResourceInventory {
    RuntimeResourceInventory::collect(
        COMMAND_REGISTRIES
            .iter()
            .map(|n| RegistryInventory::new(n, 0, 0))
            .collect(),
    )
    .unwrap()
}

#[test]
fn closure_is_monotonic_and_cleanup_remains_admitted() {
    let _serial = SERIAL.lock().unwrap();
    let gate = NativeAdmission::default();
    assert!(gate.ensure_idle_closed().is_err());
    let work = gate.admit(false).unwrap();
    assert_eq!(gate.active_entries(), 1);
    assert!(gate.ensure_idle_closed().is_err());
    gate.close().unwrap();
    gate.close().unwrap();
    assert!(gate.admit(false).is_err());
    assert!(gate.validate(&inventory(), inventory_revision()).is_err());
    drop(work);
    let snapshot = inventory();
    assert!(gate.ensure_idle_closed().is_ok());
    assert!(gate.validate(&snapshot, snapshot.revision).is_ok());
    let cleanup = gate.admit(true).unwrap();
    assert!(gate.validate(&snapshot, snapshot.revision).is_err());
    drop(cleanup);
    assert!(gate.validate(&snapshot, snapshot.revision).is_err());
    let fresh = inventory();
    let proof = gate.validate(&fresh, fresh.revision).unwrap();
    assert!(!proof.replacement_allowed);
    assert!(proof.closed);
}

#[test]
fn only_complete_idle_current_closed_inventories_can_validate() {
    let _serial = SERIAL.lock().unwrap();
    let gate = NativeAdmission::default();
    let snapshot = inventory();
    assert!(gate.validate(&snapshot, snapshot.revision).is_err());
    gate.close().unwrap();
    let mut snapshot = inventory();
    assert!(gate.validate(&snapshot, snapshot.revision + 1).is_err());
    snapshot.blocking_resources = 1;
    assert!(gate.validate(&snapshot, snapshot.revision).is_err());
    snapshot.blocking_resources = 0;
    snapshot.complete = false;
    assert!(gate.validate(&snapshot, snapshot.revision).is_err());
    snapshot.complete = true;
    assert!(gate.validate(&snapshot, snapshot.revision).is_ok());
}

// Resolve the short module spelling from explicit imports, including grouped
// imports. A similarly named local module is not an admission contract.
fn imports_admission(source: &syn::File) -> bool {
    fn contains(tree: &syn::UseTree, prefix: &str) -> bool {
        match tree {
            syn::UseTree::Path(path) => contains(&path.tree, &format!("{prefix}{}::", path.ident)),
            syn::UseTree::Group(group) => group.items.iter().any(|tree| contains(tree, prefix)),
            syn::UseTree::Name(name) => {
                name.ident == "runtime_admission" && matches!(prefix, "cem_ml::" | "crate::")
            }
            _ => false,
        }
    }
    source.items.iter().any(|item| {
        matches!(item,
        syn::Item::Use(import) if import.attrs.is_empty() && contains(&import.tree, ""))
    })
}

fn has_direct_guard(body: &str, imported_admission: bool) -> bool {
    let module = if imported_admission {
        r"(?:(?:crate|cem_ml)::)?runtime_admission"
    } else {
        r"(?:crate|cem_ml)::runtime_admission"
    };
    let fallible = format!(
        r"^let _(?:native|permit) = {module}::admit\((?:true|false)\)\.map_err\([a-zA-Z_][a-zA-Z_0-9:]*\)\?;"
    );
    // Cleanup exports may retain their permit with let-else and refuse immediately.
    let cleanup = format!(
        r"^let\s+Ok\(_(?:native|permit)\)\s*=\s*{module}::admit\(true\)\s+else\s*\{{\s*return false;\s*\}};"
    );
    regex::Regex::new(&fallible).unwrap().is_match(body)
        || regex::Regex::new(&cleanup).unwrap().is_match(body)
}

// Only a single tail call to a same-file private synchronous helper is admitted.
// Arguments must be parameters or literals: evaluating them cannot do work before
// the helper acquires its RAII permit. Do not recursively trust delegate chains.
fn has_guarded_delegate(source: &syn::File, name: &str) -> bool {
    let functions: Vec<_> = source
        .items
        .iter()
        .filter_map(|item| match item {
            syn::Item::Fn(function) => Some(function),
            _ => None,
        })
        .collect();
    let Some(wrapper) = functions.iter().find(|function| function.sig.ident == name) else {
        return false;
    };
    let [syn::Stmt::Expr(syn::Expr::Call(call), None)] = wrapper.block.stmts.as_slice() else {
        return false;
    };
    let syn::Expr::Path(target) = call.func.as_ref() else {
        return false;
    };
    let Some(target) = target.path.get_ident().filter(|_| target.qself.is_none()) else {
        return false;
    };
    // A function parameter can shadow a same-file function with the same name.
    if wrapper.sig.inputs.iter().any(|input| {
        matches!(input, syn::FnArg::Typed(input)
            if matches!(input.pat.as_ref(), syn::Pat::Ident(parameter)
                if parameter.ident == *target))
    }) {
        return false;
    }
    if !call.args.iter().all(|arg| match arg {
        syn::Expr::Lit(_) => true,
        syn::Expr::Path(path) if path.qself.is_none() => wrapper.sig.inputs.iter().any(|input| {
            matches!(input, syn::FnArg::Typed(input)
                if matches!(input.pat.as_ref(), syn::Pat::Ident(parameter)
                    if path.path.is_ident(&parameter.ident)))
        }),
        _ => false,
    }) {
        return false;
    }
    let targets: Vec<_> = functions
        .iter()
        .filter(|function| function.sig.ident == *target)
        .collect();
    let [helper] = targets.as_slice() else {
        return false;
    };
    if !matches!(helper.vis, syn::Visibility::Inherited) || helper.sig.asyncness.is_some() {
        return false;
    }
    let Some(syn::Stmt::Local(guard)) = helper.block.stmts.first() else {
        return false;
    };
    if !guard.attrs.is_empty()
        || !matches!(&guard.pat, syn::Pat::Ident(binding)
        if binding.ident == "_native" && binding.by_ref.is_none() && binding.subpat.is_none())
    {
        return false;
    }
    let Some(init) = &guard.init else {
        return false;
    };
    let syn::Expr::Try(propagate) = init.expr.as_ref() else {
        return false;
    };
    let syn::Expr::MethodCall(map) = propagate.expr.as_ref() else {
        return false;
    };
    if map.method != "map_err" || map.args.len() != 1 || !matches!(&map.args[0], syn::Expr::Path(_))
    {
        return false;
    }
    let syn::Expr::Call(admit) = map.receiver.as_ref() else {
        return false;
    };
    let syn::Expr::Path(path) = admit.func.as_ref() else {
        return false;
    };
    let valid_path = [
        "crate::runtime_admission::admit",
        "cem_ml::runtime_admission::admit",
    ]
    .iter()
    .any(|expected| {
        path.qself.is_none()
            && path.path.leading_colon.is_none()
            && path
                .path
                .segments
                .iter()
                .map(|segment| segment.ident.to_string())
                .eq(expected.split("::").map(str::to_owned))
    });
    valid_path
        && admit.args.len() == 1
        && matches!(&admit.args[0], syn::Expr::Lit(literal) if matches!(literal.lit, syn::Lit::Bool(_)))
}

#[test]
fn entry_limit_and_every_generated_export_have_explicit_native_contracts() {
    let _serial = SERIAL.lock().unwrap();
    let gate = NativeAdmission::default();
    let entries: Vec<_> = (0..256).map(|_| gate.admit(false).unwrap()).collect();
    assert!(gate.admit(false).is_err());
    gate.close().unwrap();
    drop(entries);
    assert_eq!(gate.active_entries(), 0);
    assert!(gate.admit(true).is_ok());

    // Discover modules recursively: new exports must choose an entry guard or
    // explicitly extend the bounded observation/control exception contract.
    fn sources(root: &std::path::Path, files: &mut Vec<std::path::PathBuf>) {
        for entry in std::fs::read_dir(root).unwrap() {
            let path = entry.unwrap().path();
            if path.is_dir() {
                sources(&path, files);
            } else if path.extension().is_some_and(|ext| ext == "rs") {
                files.push(path);
            }
        }
    }
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    let mut files = vec![
        root.join("src/api/wasm.rs"),
        root.join("../cem_ql/src/api/wasm.rs"),
    ];
    sources(&root.join("src/api/wasm"), &mut files);
    sources(&root.join("../cem_ql/src/api/wasm"), &mut files);
    let exceptions = [
        "version",
        "capabilityManifest",
        "nodeWorkerCapabilityManifest",
        "browserWorkerCapabilityManifest",
        "workerProtocolDescriptor",
        "runtimeMemoryStatus",
        "templateCompilationCacheStats",
        "cemQlVersion",
        "retainedRenderCacheStats",
        "commandNativeResourceInventory",
        "commandNativeMemoryIdentity",
        "closeCommandNativeAdmission",
        "validateCommandNativeClosure",
        "prepareCommandNativeRetirement",
        "confirmation",
    ];
    let exports = regex::Regex::new(r#"(?s)#\[(?:wasm_bindgen|wasm_bindgen::prelude::wasm_bindgen)\([^\]]*js_name\s*=\s*"([^"]+)"[^\]]*\)\]\s*(?:#\[[^\]]*\]\s*)*pub fn ([a-zA-Z_][a-zA-Z_0-9]*)[^{]+\{"#).unwrap();
    let all = regex::Regex::new(r#"(?s)#\[(?:wasm_bindgen|wasm_bindgen::prelude::wasm_bindgen)(?:\([^\]]*\))?\]\s*(?:#\[[^\]]*\]\s*)*pub fn"#).unwrap();
    let mut total = 0;
    for file in files {
        let source = std::fs::read_to_string(&file).unwrap();
        let parsed = syn::parse_file(&source).unwrap();
        let imported_admission = imports_admission(&parsed);
        let captures: Vec<_> = exports.captures_iter(&source).collect();
        assert_eq!(
            captures.len(),
            all.find_iter(&source).count(),
            "unnamed entrypoint: {}",
            file.display()
        );
        for capture in captures {
            total += 1;
            let name = &capture[1];
            if exceptions.contains(&name) {
                continue;
            }
            let end = capture.get(0).unwrap().end();
            let body = source[end..].trim_start();
            if body.starts_with("let _native = match") {
                assert!(
                    body.lines()
                        .take(2)
                        .collect::<String>()
                        .contains("runtime_admission::admit("),
                    "unguarded {name}"
                );
            } else {
                assert!(
                    has_direct_guard(body, imported_admission)
                        || has_guarded_delegate(&parsed, &capture[2]),
                    "unguarded {name} in {}",
                    file.display()
                );
            }
        }
    }
    assert!(total > 130);
}

#[test]
fn short_admission_paths_require_an_explicit_native_import() {
    for import in [
        "use cem_ml::runtime_admission;",
        "use cem_ml::{import::Catalog, runtime_admission};",
        "use crate::runtime_admission;",
    ] {
        assert!(imports_admission(&syn::parse_file(import).unwrap()));
    }
    for import in [
        "use other::runtime_admission;",
        "use cem_ml::*;",
        "mod runtime_admission {}",
        "use other::runtime_admission as runtime_admission;",
    ] {
        assert!(!imports_admission(&syn::parse_file(import).unwrap()));
    }
    for guard in [
        "let _permit = runtime_admission::admit(false).map_err(Error::from)?;",
        "let Ok(_permit) = runtime_admission::admit(true) else { return false; };",
    ] {
        assert!(has_direct_guard(guard, true));
        assert!(!has_direct_guard(guard, false));
        assert!(!has_direct_guard(&format!("work(); {guard}"), true));
    }
}

#[test]
fn cleanup_export_audit_requires_a_retained_permit_and_immediate_refusal() {
    let guard = "let Ok(_native) = cem_ml::runtime_admission::admit(true) else { return false; };";
    assert!(has_direct_guard(guard, false));
    for invalid in [
        guard.replace("let Ok", "work(); let Ok"),
        guard.replace("Ok(_native)", "Ok(_)"),
        guard.replace("return false;", "work(); return false;"),
        guard.replace("admit(true)", "admit(work())"),
        guard.replace("runtime_admission", "other"),
    ] {
        assert!(!has_direct_guard(&invalid, false), "accepted {invalid}");
    }
}

#[test]
fn delegated_export_audit_requires_immediate_guarded_work() {
    let source = r#"
        pub fn finish(id: u32) -> Result<(), Error> { capture(id, false) }
        fn capture(id: u32, literal: bool) -> Result<(), Error> {
            let _native = cem_ml::runtime_admission::admit(false).map_err(Error::from)?;
            work(id, literal)
        }
    "#;
    let accepts = |source: &str| has_guarded_delegate(&syn::parse_file(source).unwrap(), "finish");
    assert!(accepts(source));
    assert!(accepts(&source.replace("cem_ml::", "crate::")));
    for (label, changed) in [
        (
            "missing guard",
            source.replace(
                "let _native = cem_ml::runtime_admission::admit(false).map_err(Error::from)?;",
                "",
            ),
        ),
        (
            "late guard",
            source.replace("let _native", "work(id, literal); let _native"),
        ),
        ("discarded permit", source.replace("let _native", "let _")),
        (
            "unpropagated refusal",
            source.replace("map_err(Error::from)?", "map_err(Error::from)"),
        ),
        (
            "computed argument",
            source.replace("capture(id, false)", "capture(work(), false)"),
        ),
        (
            "work before delegation",
            source.replace("capture(id, false)", "work(); capture(id, false)"),
        ),
        (
            "work after delegation",
            source.replace("capture(id, false)", "capture(id, false)?; work()"),
        ),
        (
            "qualified target",
            source.replace("capture(id, false)", "other::capture(id, false)"),
        ),
        (
            "async target",
            source.replace("fn capture", "async fn capture"),
        ),
        (
            "public target",
            source.replace("fn capture", "pub fn capture"),
        ),
        ("missing target", source.replace("fn capture", "fn another")),
        (
            "shadowed target",
            source.replace(
                "fn finish(id: u32)",
                "fn finish(id: u32, capture: Callback)",
            ),
        ),
        (
            "conditional guard",
            source.replace("let _native", "#[cfg(feature = \"guard\")] let _native"),
        ),
        (
            "indirect delegation",
            source.replace(
                "let _native = cem_ml::runtime_admission::admit(false).map_err(Error::from)?;",
                "return another(id);",
            ),
        ),
        (
            "different admission",
            source.replace("runtime_admission::admit", "other::admit"),
        ),
        (
            "computed admission",
            source.replace("admit(false)", "admit(work())"),
        ),
    ] {
        assert!(!accepts(&changed), "accepted {label}");
    }
}

#[test]
fn retirement_freezes_cleanup_until_the_original_permit_is_dropped() {
    let _serial = SERIAL.lock().unwrap();
    let gate = NativeAdmission::default();
    let snapshot = inventory();
    assert!(gate
        .prepare_retirement(&snapshot, snapshot.revision)
        .is_err());
    gate.close().unwrap();
    let old = inventory();
    drop(gate.admit(true).unwrap());
    assert!(gate.prepare_retirement(&old, old.revision).is_err());
    // Failed preparation leaves cleanup available.
    drop(gate.admit(true).unwrap());
    let current = inventory();
    let permit = gate.prepare_retirement(&current, current.revision).unwrap();
    assert_eq!(permit.inventory_revision(), current.revision);
    assert!(permit.frozen_revision() > current.revision);
    assert_eq!(
        gate.active_entries(),
        1,
        "the retirement permit remains a native root"
    );
    assert!(gate.admit(true).is_err());
    assert!(gate.admit(false).is_err());
    assert!(gate.ensure_idle_closed().is_err());
    assert!(gate
        .prepare_retirement(&inventory(), inventory_revision())
        .is_err());
    gate.close().unwrap();
    assert_eq!(inventory_revision(), permit.frozen_revision());
    drop(permit);
    assert_eq!(gate.active_entries(), 0);
    assert!(gate.admit(false).is_err());
    drop(gate.admit(true).unwrap());
    assert!(gate.prepare_retirement(&current, current.revision).is_err());
    let current = inventory();
    let permit = gate.prepare_retirement(&current, current.revision).unwrap();
    drop(permit);
}

#[test]
fn retirement_refuses_live_entries_and_incomplete_resource_handoffs() {
    let _serial = SERIAL.lock().unwrap();
    let gate = NativeAdmission::default();
    gate.close().unwrap();
    let work = gate.admit(true).unwrap();
    assert!(gate
        .prepare_retirement(&inventory(), inventory_revision())
        .is_err());
    drop(work);
    for kind in 0..3 {
        let mut snapshot = inventory();
        match kind {
            0 => snapshot.complete = false,
            1 => snapshot.blocking_resources = 1,
            _ => snapshot.replacement_allowed = true,
        }
        assert!(gate
            .prepare_retirement(&snapshot, snapshot.revision)
            .is_err());
        drop(gate.admit(true).unwrap());
    }
}
