use std::sync::Arc;

use cem_ml::{
    css_emission::{emit_css_stylesheet, CssRuleMode},
    css_resources::{resolve_css_resources, CssResourcePlan},
    import::import_data,
    module_resolution::{
        CemModuleUrlContext, CemModuleUrlFrame, CemModuleUrlResolutionCapability,
        CemResolutionContextHandle, CemScopedModuleUrlResolver,
    },
};

fn plan(css: &str) -> CssResourcePlan {
    let tree = import_data(css, "text/css", "cem", "urn:css:owner").unwrap();
    let handle = CemResolutionContextHandle::new("fixture");
    let resolver = CemScopedModuleUrlResolver::new().with_context(
        handle.clone(),
        CemModuleUrlContext {
            identity: "fixture".into(),
            resolver_identity: "fixture".into(),
            resource_policy_stamp: "policy".into(),
            frames: vec![CemModuleUrlFrame::new(
                "page",
                "https://example.test/page.html",
            )],
        },
    );
    resolve_css_resources(
        tree,
        &CemModuleUrlResolutionCapability::new(Arc::new(resolver), handle),
        "https://example.test/styles/main.css",
    )
    .unwrap()
}
fn first_rule(plan: &CssResourcePlan) -> u32 {
    let root = plan.tree.node(0).unwrap().children[0];
    plan.tree.node(root).unwrap().children[0]
}

const RESET: &str = "color:inherit !important; background-color:transparent !important; background-image:none !important;";

fn sheet(css: &str, mode: CssRuleMode) -> cem_ml::css_emission::CssStylesheetEmission {
    emit_css_stylesheet(&plan(css), mode, "fixture").unwrap()
}

#[test]
fn forced_reset_admits_exact_guard_and_decoded_keywords_with_source_ranges() {
    for guard in ["(forced-colors: active)", r"(FORCED-COLORS/**/: a\63 tive)"] {
        let css = format!("@media {guard} {{ .label {{ {RESET} font-weight:bold; }} }}");
        let result = sheet(&css, CssRuleMode::Declaration);
        assert!(
            result.body.diagnostics.is_empty(),
            "{:?}",
            result.body.diagnostics
        );
        assert_eq!(result.body.css().matches("!important").count(), 3);
        assert!(result.body.css().contains("font-weight:bold;"));
        for part in result
            .body
            .fragments
            .iter()
            .filter(|p| p.text.contains("!important"))
        {
            assert!(part.source.origin().is_some());
            let range = part.range;
            assert!(
                css[range.offset as usize..(range.offset + range.length) as usize]
                    .contains("!important")
            );
        }
    }
    let escaped = sheet(
        r"@media (forced-colors:active) { .label { c\6flor:i\6e herit !/**/IMPORTANT; background-color:TRANSPARENT !important; background-image:NONE !important; }}",
        CssRuleMode::Declaration,
    );
    assert!(escaped.body.diagnostics.is_empty());
    assert_eq!(escaped.body.css().matches("!important").count(), 3);
}

#[test]
fn forced_reset_denies_unproven_guards_and_instance_mode() {
    for guard in [
        "(forced-colors:none)",
        "not (forced-colors:active)",
        "(forced-colors:active),screen",
        "(forced-colors:active) or (width > 1px)",
        "(forced-colors:active) and (width > 1px)",
        "((forced-colors:active))",
        "(width > 1px)",
        "(future:forced-colors)",
        "all",
    ] {
        let result = sheet(
            &format!("@media {guard} {{ .label {{ {RESET} }} }}"),
            CssRuleMode::Declaration,
        );
        assert_eq!(result.body.css(), "", "{guard}");
        assert_eq!(result.body.diagnostics.len(), 3, "{guard}");
    }
    let result = sheet(
        &format!("@media (forced-colors:active) {{ .label {{ {RESET} }} }}"),
        CssRuleMode::Instance,
    );
    assert_eq!(result.body.css(), "");
    assert!(result
        .body
        .diagnostics
        .iter()
        .all(|d| d.code == "cem.scoped_css.important_unsupported"));
}

#[test]
fn forced_reset_requires_complete_unique_literal_bundle() {
    for bundle in [
        RESET.replace("background-image:none !important;", ""),
        format!("{RESET} width:1px !important;"),
        format!("{RESET} color:inherit !important;"),
        RESET.replace("color:inherit", "color:red"),
        RESET.replace("color:inherit", "color:var(--ink)"),
        RESET.replace("background-color:transparent", "background-color:inherit"),
        RESET.replace("background-image:none", "background-image:url(icon.svg)"),
        RESET.replace("background-image:none", "background:none"),
        RESET.replace("background-image:none", "--background-image:none"),
        RESET.replace("color:inherit", "color:inherit initial"),
        RESET.replace("background-image:none", "background-image:url(bad url)"),
    ] {
        let result = sheet(
            &format!("@media (forced-colors:active) {{ .label {{ {bundle} opacity:.5; }} }}"),
            CssRuleMode::Declaration,
        );
        assert!(!result.body.css().contains("!important"), "{bundle}");
        assert!(result.body.css().contains("opacity:.5;"));
        assert!(!result.body.diagnostics.is_empty());
    }
}

#[test]
fn forced_reset_permission_stays_in_guarded_subtrees_and_declaration_runs() {
    let css = format!(".label {{ color:red; @media (forced-colors:active) {{ {RESET} @supports (display:block) {{ .child {{ {RESET} }} }} }} color:blue; }} .outside {{ {RESET} }}");
    let result = sheet(&css, CssRuleMode::Declaration);
    assert_eq!(result.body.css().matches("!important").count(), 6);
    assert_eq!(result.body.diagnostics.len(), 3);
    assert!(result.body.css().starts_with(".label {color:red;@media"));
    assert!(result.body.css().ends_with("color:blue;}"));
    let split = sheet("@media (forced-colors:active) { .label {color:inherit !important; @supports (display:block) {background-color:transparent !important; background-image:none !important;} }}", CssRuleMode::Declaration);
    assert_eq!(split.body.css(), "");
    assert_eq!(split.body.diagnostics.len(), 3);
}

#[test]
fn forced_reset_does_not_bypass_selector_or_keyframe_policy() {
    for selector in ["#id", ".a.b.c", ".a.a"] {
        let result = sheet(
            &format!("@media (forced-colors:active) {{ {selector} {{ {RESET} }} }}"),
            CssRuleMode::Declaration,
        );
        assert_eq!(result.body.css(), "");
        assert!(!result.body.diagnostics.is_empty());
    }
    let result = sheet(
        &format!("@media (forced-colors:active) {{ @keyframes paint {{ to {{ {RESET} }} }} }}"),
        CssRuleMode::Declaration,
    );
    assert!(!result.body.css().contains("!important"));
    assert_eq!(result.body.diagnostics.len(), 3);
}

#[test]
fn forced_reset_context_free_fragments_remain_denied() {
    let plan = plan(&format!(".label {{ {RESET} }}"));
    let result =
        cem_ml::css_emission::emit_css_rule_declarations_with_resources(&plan, first_rule(&plan))
            .unwrap();
    assert!(result.declarations.is_empty());
    assert_eq!(result.diagnostics.len(), 3);
}

fn import_closure(css: &str) -> cem_ml::css_imports::CssImportClosure {
    let handle = CemResolutionContextHandle::new("fixture");
    let capability = CemModuleUrlResolutionCapability::new(
        Arc::new(CemScopedModuleUrlResolver::new().with_context(
            handle.clone(),
            CemModuleUrlContext {
                identity: "fixture".into(),
                resolver_identity: "fixture".into(),
                resource_policy_stamp: "policy".into(),
                frames: vec![CemModuleUrlFrame::new(
                    "page",
                    "https://example.test/page.html",
                )],
            },
        )),
        handle,
    );
    cem_ml::css_imports::CssImportClosure::new(
        import_data(css, "text/css", "cem", "urn:style").unwrap(),
        "https://example.test/main.css",
        capability,
        cem_ml::css_imports::CssImportLimits::default(),
        cem_ml::scheduler::AbortSignal::new(),
    )
    .unwrap()
}

#[test]
fn forced_reset_private_shared_and_instance_import_closures_keep_local_guards() {
    use cem_ml::css_emission::{emit_css_import_closure, CssManagedScope};
    for scope in [
        CssManagedScope::Private {
            tag: "cem-select".into(),
            context: None,
        },
        CssManagedScope::Shared {
            name: "labels".into(),
            context: None,
        },
        CssManagedScope::Instance,
    ] {
        for local_guard in [false, true] {
            let mut closure = import_closure("@import 'child.css' (forced-colors:active);");
            let request = closure.next_import().unwrap().unwrap();
            let rule = format!(".label {{ {RESET} }}");
            let css = if local_guard {
                format!("@media (forced-colors:active) {{ {rule} }}")
            } else {
                rule
            };
            closure
                .complete_import(
                    request.id,
                    import_data(&css, "text/css", "cem", "urn:child").unwrap(),
                    &request.resolution.resolved_url,
                )
                .unwrap();
            assert!(closure.next_import().unwrap().is_none());
            let emitted = emit_css_import_closure(&closure, &scope, "owner").unwrap();
            let admitted = local_guard && !matches!(scope, CssManagedScope::Instance);
            assert_eq!(
                emitted.css().matches("!important").count(),
                if admitted { 3 } else { 0 }
            );
            assert_eq!(emitted.diagnostics.len(), if admitted { 0 } else { 3 });
            for d in emitted.diagnostics {
                assert_eq!(d.sheet, 1);
                assert_eq!(d.diagnostic.code, "cem.scoped_css.important_unsupported");
            }
        }
    }
}

#[test]
fn forced_reset_cache_revision_does_not_reuse_old_compilation_keys() {
    let closure = import_closure(&format!(
        "@media (forced-colors:active) {{.label {{{RESET}}}}}"
    ));
    let key = cem_ml::css_emission::css_stylesheet_cache_key(&closure, "owner").unwrap();
    assert!(key.starts_with("cem-css-cache-2-"));
    assert_eq!(
        key,
        cem_ml::css_emission::css_stylesheet_cache_key(&closure, "owner").unwrap()
    );
}
