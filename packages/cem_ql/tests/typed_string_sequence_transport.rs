use cem_ml::{
    operation_control::{
        ExecutionScopeKind, ExecutionScopeRegistration, OperationControl, ROOT_EXECUTION_SCOPE_ID,
    },
    scheduler::ScopePolicy,
    value::{
        artifact::{CemValueArtifactLimits, CemValueGraph, CemValueProvenance},
        string_sequence::{decode_strings, encode_utf16},
    },
};
use cem_ql::{
    eval::{
        output::output_attribute,
        portable::{decode_values, decode_values_with_control, encode_values},
    },
    render::{
        compile_template, render_compiled_template, CompileTemplateOptions, RenderPlanNode,
        TemplateData,
    },
};

fn native_render(source: &str, data: &TemplateData) -> cem_ql::render::RenderPlan {
    render_compiled_template(
        &compile_template(source, &CompileTemplateOptions::default()),
        data,
    )
}

fn fixture(values: &[&str]) -> Vec<u8> {
    let values: Vec<Vec<u16>> = values.iter().map(|s| s.encode_utf16().collect()).collect();
    encode_utf16(
        &values.iter().map(Vec::as_slice).collect::<Vec<_>>(),
        &Default::default(),
        &mut || Ok(()),
    )
    .unwrap()
}

#[test]
fn native_slice_and_constructed_attribute_transport_keep_string_boundaries() {
    let limits = CemValueArtifactLimits::default();
    for values in [
        vec![],
        vec![""],
        vec!["", " a,b ", "\"<&", "line\r\nnext", "👩🏽‍💻", "same", "same"],
    ] {
        let bytes = fixture(&values);
        let native = decode_values(&bytes, &limits).unwrap();
        let mut data = TemplateData::default();
        data.bind_native_slice("selection", native).unwrap();
        let plan = native_render("{output | {attribute @name=selected-values @value={dom:reference(datadom.slices.selection.targets)}}}", &data);
        assert!(plan.diagnostics.is_empty(), "{:?}", plan.diagnostics);
        let RenderPlanNode::Element { attributes, .. } = &plan.nodes[0] else {
            panic!("output required")
        };
        let transported = encode_values(
            &cem_ql::eval::ItemStream::once(output_attribute(attributes[0].clone())),
            &limits,
        )
        .unwrap();
        assert_eq!(
            decode_strings(
                &transported,
                0,
                Some("selected-values"),
                &limits,
                &mut || Ok(())
            )
            .unwrap(),
            values
        );
        let mut receiver = TemplateData::default();
        receiver
            .bind_native_attribute(decode_values(&transported, &limits).unwrap().items[0].clone())
            .unwrap();
        let rendered = native_render(
            "{output | {$seq:count(datadom.attributes.selected-values.targets)}}",
            &receiver,
        );
        assert!(
            rendered.diagnostics.is_empty(),
            "{:?}",
            rendered.diagnostics
        );
        assert_eq!(
            cem_ql::render::render_plan_to_html(&rendered),
            format!("<output>{}</output>", values.len())
        );
    }
}

#[test]
fn different_provenance_is_not_different_semantic_selection() {
    let limits = CemValueArtifactLimits::default();
    let original = fixture(&["ada", "ada", "grace"]);
    let mut graph = CemValueGraph::decode(&original, &limits).unwrap();
    graph.records[1].provenance = Some(CemValueProvenance {
        source_uri: Some("memory:other-owner".into()),
        source_key: Some("selected".into()),
        line_number: Some(7),
    });
    let other = graph.encode(&limits).unwrap();
    assert_ne!(other, original);
    let transported = encode_values(&decode_values(&other, &limits).unwrap(), &limits).unwrap();
    assert_eq!(
        decode_strings(&transported, 0, None, &limits, &mut || Ok(())).unwrap(),
        ["ada", "ada", "grace"]
    );
    let retained = CemValueGraph::decode(&transported, &limits).unwrap();
    assert!(retained.records.iter().any(|r| r
        .provenance
        .as_ref()
        .and_then(|p| p.source_uri.as_deref())
        == Some("memory:other-owner")));
}

#[test]
fn transport_releases_native_memory_on_refusal_cancel_and_owner_drop() {
    let bytes = fixture(&["ada", "grace"]);
    let limits = CemValueArtifactLimits::default();
    let control = OperationControl::default();
    for failure in ["budget", "corruption", "cancel"] {
        let scope = control
            .register_scope(
                ROOT_EXECUTION_SCOPE_ID,
                ExecutionScopeRegistration::inherited(
                    ExecutionScopeKind::Template,
                    failure,
                    if failure == "budget" {
                        ScopePolicy::host_root().with_memory_bytes(8)
                    } else {
                        ScopePolicy::host_root()
                    },
                ),
            )
            .unwrap();
        if failure == "cancel" {
            control.cancel_scope(scope, None, None).unwrap();
        }
        let input = if failure == "corruption" {
            &bytes[..bytes.len() - 1]
        } else {
            &bytes
        };
        assert!(decode_values_with_control(input, &limits, &control, scope).is_err());
        assert_eq!(control.memory_charged(scope).unwrap(), 0);
        assert_eq!(control.memory_charged(ROOT_EXECUTION_SCOPE_ID).unwrap(), 0);
    }
    let retained =
        decode_values_with_control(&bytes, &limits, &control, ROOT_EXECUTION_SCOPE_ID).unwrap();
    assert!(control.memory_charged(ROOT_EXECUTION_SCOPE_ID).unwrap() > 0);
    assert_eq!(encode_values(&retained, &limits).unwrap(), bytes);
    drop(retained);
    assert_eq!(control.memory_charged(ROOT_EXECUTION_SCOPE_ID).unwrap(), 0);
}

#[test]
fn native_constructor_emits_reproducible_browser_transport_fixtures() {
    let cases = [
        ("empty.cemv", vec![]),
        ("single-empty.cemv", vec![""]),
        (
            "strings.cemv",
            vec!["", " a,b ", "\"<&", "line\r\nnext", "👩🏽‍💻", "same", "same"],
        ),
    ];
    for (name, values) in cases {
        let bytes = fixture(&values);
        assert_eq!(
            decode_strings(&bytes, 0, None, &Default::default(), &mut || Ok(())).unwrap(),
            values
        );
        if let Some(directory) = std::env::var_os("CEM_TYPED_STRING_FIXTURES") {
            let directory = std::path::PathBuf::from(directory);
            std::fs::create_dir_all(&directory).unwrap();
            std::fs::write(directory.join(name), bytes).unwrap();
        } else {
            assert_eq!(
                bytes,
                std::fs::read(
                    std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
                        .join("tests/fixtures/typed-string-sequence")
                        .join(name)
                )
                .unwrap()
            );
        }
    }
}
