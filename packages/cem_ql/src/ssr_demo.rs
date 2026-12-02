//! Package-owned demo participant. Only the page coordinator can select it.
use crate::{
    eval::{AtomValue, Item, ItemStream, RetainedCemNode},
    render::{compile_template, CompileTemplateOptions, RenderPlan, RenderPlanNode},
    retained_template::RetainedTemplate,
    ssr_island::PreparedInlineIsland,
    ssr_preparation::{check, problem, InlineDefinition},
};
use cem_ml::{
    diagnostics::Diagnostic,
    import::element_tree::retain_html_elements,
    operation_control::{OperationControl, ROOT_EXECUTION_SCOPE_ID},
    parser::{
        tree::{CemTreeNodeKind, RetainedCemTree},
        AstNodeId,
    },
    schema::registry::HTML_NAMESPACE_URI,
    ssr_artifact::CemSsrPageArtifact,
    validation::html::{html_document_ast_from_source_bytes, HtmlSourceValidationRequest},
};
use std::sync::Arc;

pub(crate) const TAG: &str = "cem-demo-element";
pub(crate) const PROFILE: (&str, &str) = ("data-cem-ssr-demo-profile", "cem-demo-element/1");
const VERSION: &str = "0.1.1";
const BINDINGS: &[&str] = &[
    "demoHasLegend",
    "demoLegend",
    "demoHasDescription",
    "demoDescription",
    "demoCodeClass",
    "demoLanguage",
    "demoHighlight",
    "demoLive",
];

pub(crate) fn definition(
    page: &CemSsrPageArtifact,
    source: Arc<RetainedCemTree>,
    body: AstNodeId,
) -> Result<InlineDefinition, Vec<Diagnostic>> {
    let template = compile_template(
        include_str!("ssr_demo/view.cemt"),
        &CompileTemplateOptions {
            host_bindings: BINDINGS.iter().map(|name| (*name).into()).collect(),
            source_uri: Some("builtin://cem-demo-element/view.cemt".into()),
            ..Default::default()
        },
    );
    if template
        .diagnostics
        .iter()
        .any(|d| d.severity.is_hard_violation())
    {
        return Err(template.diagnostics);
    }
    debug_assert!(template.stylesheets.is_empty());
    if template.module_map.is_some() {
        return Err(problem(
            page,
            Some(&source),
            Some(body),
            "cem.ssr.demo_contract",
            "The built-in demo template requires no module map",
        ));
    }
    Ok(InlineDefinition {
        source,
        source_declaration: body,
        declaration: body,
        template: body,
        tag: TAG.into(),
        version: Some(VERSION.into()),
        retained: Arc::new(RetainedTemplate::new(template)),
        shared_scope: None,
        stylesheet_coordination: false,
        external: None,
        document_map_hash: None,
        external_map_receipt: None,
        module_receipts: vec![],
    })
}

pub(crate) fn bind(
    island: &mut PreparedInlineIsland,
    control: &OperationControl,
) -> Result<(), Vec<Diagnostic>> {
    let prepared = island.prepared();
    let page = prepared.page();
    let tree = &prepared.elements().tree;
    let host = prepared.instance_node();
    let fail = |message: &str| {
        problem(
            page,
            Some(tree),
            Some(host),
            "cem.ssr.demo_profile",
            message,
        )
    };
    let attr = |name| super::ssr_page::attr(tree, host, name);
    let Some(envelope) = island.payload_envelope() else {
        return Err(fail(
            "The demo SSR profile requires one direct inline template",
        ));
    };
    if ["src", "source", "text"]
        .iter()
        .any(|name| attr(name).is_some())
        || super::ssr_page::attr(tree, envelope.node_id(), "type")
            .is_some_and(|value| value != "text/html")
    {
        return Err(fail(
            "External, overridden and typed template sources need separate admission",
        ));
    }
    let language = attr("type")
        .unwrap_or_else(|| "html".into())
        .to_ascii_lowercase();
    let content_type = match language.as_str() {
        "html" => "text/html",
        "cem-ml" => "application/cem",
        _ => return Err(fail("The demo SSR profile supports HTML and CEM-ML")),
    };
    let legend = attr("legend");
    let description = attr("description");
    if legend
        .iter()
        .chain(description.iter())
        .any(|text| text.contains(['<', '&']))
    {
        return Err(fail("Demo legends and descriptions must be plain text"));
    }
    let mut source = String::new();
    for root in island.payload() {
        if language == "cem-ml" && tree.node(root.node_id()).unwrap().kind != CemTreeNodeKind::Text
        {
            return Err(fail("A CEM-ML demo template must contain text"));
        }
        write_source(tree, root.node_id(), &mut source, 0)
            .map_err(|()| fail("Demo source exceeds the passive HTML serialization profile"))?;
    }
    check(page, control)?;
    let markup = cem_ml::api::source_highlight::highlight_source_fragment(&source, content_type);
    let fragment = |markup: &str| fragment_items(markup).map_err(|error| fail(&error));
    let highlight = fragment(&markup)?;
    let live = if attr("demo").as_deref() == Some("false") {
        vec![]
    } else if language == "html" {
        island
            .payload()
            .iter()
            .map(RetainedCemNode::query_item)
            .collect()
    } else {
        let output = cem_ml::interpreter::light_dom::render_html(&source);
        if !output.diagnostics.is_empty() {
            return Err(fail("CEM-ML demo source must render without diagnostics"));
        }
        fragment(&output.rendered)?
    };
    let highlight = html_projection(highlight, envelope, control)
        .map_err(|()| fail("Demo highlight cannot enter its HTML output range"))?;
    let live = html_projection(live, envelope, control)
        .map_err(|()| fail("Live demo cannot enter its HTML output range"))?;
    check(page, control)?;
    let string = |value: String| ItemStream::once(Item::Atomic(AtomValue::String(value)));
    let boolean = |value| ItemStream::once(Item::Atomic(AtomValue::Boolean(value)));
    island.bindings_mut().extend([
        ("demoHasLegend".into(), boolean(legend.is_some())),
        ("demoLegend".into(), string(legend.unwrap_or_default())),
        ("demoHasDescription".into(), boolean(description.is_some())),
        (
            "demoDescription".into(),
            string(description.unwrap_or_default()),
        ),
        (
            "demoCodeClass".into(),
            string(format!("cem-source-code language-{language}")),
        ),
        ("demoLanguage".into(), string(language)),
        ("demoHighlight".into(), highlight),
        ("demoLive".into(), live),
    ]);
    Ok(())
}

fn html_projection(
    items: Vec<Item>,
    envelope: &RetainedCemNode,
    control: &OperationControl,
) -> Result<ItemStream, ()> {
    let plan = RenderPlan {
        nodes: vec![RenderPlanNode::Reference {
            reference: cem_ml::value::CemReference::new(items),
            source_map: envelope
                .owner()
                .node_source_map(envelope.node_id())
                .unwrap_or_default(),
        }],
        diagnostics: vec![],
        host_attribute_updates: vec![],
    };
    let mut resolved = crate::render::project_render_plan_with_control(
        &plan,
        crate::eval::QueryContextScope(0),
        &crate::instance_island::LIMITS,
        control,
        ROOT_EXECUTION_SCOPE_ID,
    )
    .map_err(|_| ())?;
    strip_xml_declarations(&mut resolved.nodes);
    Ok(crate::eval::output::output_nodes_with_source(
        resolved.nodes,
        envelope.clone(),
    ))
}

fn strip_xml_declarations(nodes: &mut [RenderPlanNode]) {
    for node in nodes {
        if let RenderPlanNode::Element {
            namespace,
            attributes,
            children,
            ..
        } = node
        {
            if namespace.as_deref() == Some(HTML_NAMESPACE_URI) {
                // Retained reference expansion emits a standalone XML namespace
                // on each element. HTML fragments inherit the namespace from
                // their insertion context, as browser template clones do.
                attributes.retain(|attribute| {
                    attribute.namespace.as_deref() != Some("http://www.w3.org/2000/xmlns/")
                });
            }
            strip_xml_declarations(children);
        }
    }
}

fn fragment_items(markup: &str) -> Result<Vec<Item>, String> {
    const MAX_FRAGMENT: usize = 1024 * 1024;
    if markup.len() > MAX_FRAGMENT {
        return Err("Demo output exceeds the fragment budget".into());
    }
    // Parse in the same HTML template context used for the inert source island.
    let html = format!("<!doctype html><html><head><title>Demo fragment</title></head><body><template>{markup}</template></body></html>");
    let (document, diagnostics) =
        html_document_ast_from_source_bytes(HtmlSourceValidationRequest {
            bytes: html.as_bytes(),
            source_uri: "builtin://cem-demo-element/fragment.html",
            content_type: Some("text/html"),
        });
    if diagnostics.iter().any(|d| d.severity.is_hard_violation()) {
        return Err(format!(
            "Demo fragment requires valid passive HTML: {}",
            diagnostics
                .iter()
                .filter(|d| d.severity.is_hard_violation())
                .map(|d| d.code.as_str())
                .collect::<Vec<_>>()
                .join(", ")
        ));
    }
    let imported = retain_html_elements(
        Arc::new(document.ok_or("Demo fragment has no HTML projection")?),
        Default::default(),
    )
    .map_err(|_| "Demo fragment cannot enter the retained HTML tree")?;
    let tree = imported.tree;
    let body = imported
        .elements
        .iter()
        .find(|(id, _, _)| super::ssr_page::html(&tree, *id, "body"))
        .map(|(id, _, _)| tree.node(*id).unwrap())
        .ok_or("Demo fragment has no HTML body")?;
    let [template] = body.children.as_slice() else {
        return Err("Demo fragment escaped its template".into());
    };
    if !super::ssr_page::html(&tree, *template, "template") {
        return Err("Demo fragment has no HTML template".into());
    }
    Ok(tree
        .node(*template)
        .unwrap()
        .children
        .iter()
        .map(|id| {
            RetainedCemNode::new(tree.clone(), *id)
                .unwrap()
                .query_item()
        })
        .collect())
}

// Match browser template.innerHTML for the admitted passive HTML subset.
// Live HTML is still projected as retained nodes with their original owners.
fn write_source(
    tree: &RetainedCemTree,
    id: AstNodeId,
    out: &mut String,
    depth: usize,
) -> Result<(), ()> {
    const LIMIT: usize = crate::ssr_preparation::MAX_INLINE_TEMPLATE_BYTES;
    if depth > 64 || out.len() > LIMIT {
        return Err(());
    }
    let node = tree.node(id).ok_or(())?;
    match node.kind {
        CemTreeNodeKind::Text => escape(&node.value, false, out),
        CemTreeNodeKind::Comment => {
            out.push_str("<!--");
            out.push_str(&node.value);
            out.push_str("-->");
        }
        CemTreeNodeKind::Element => {
            let name = node.name.as_ref().ok_or(())?;
            let tag = name.local_name.as_str();
            if name.namespace_uri != HTML_NAMESPACE_URI
                || matches!(
                    tag,
                    "script"
                        | "style"
                        | "xmp"
                        | "iframe"
                        | "noembed"
                        | "noframes"
                        | "plaintext"
                        | "noscript"
                )
            {
                return Err(());
            }
            out.push('<');
            out.push_str(tag);
            for id in &node.attributes {
                let attribute = tree.node(*id).ok_or(())?;
                let name = attribute.name.as_ref().ok_or(())?;
                if !name.namespace_uri.is_empty() {
                    return Err(());
                }
                if matches!(
                    name.local_name.as_str(),
                    "data-cem-render-node-id"
                        | "data-cem-template-artifact-id"
                        | "data-cem-data-revision"
                        | "data-cem-source-fidelity"
                        | "data-cem-source-frame"
                        | "data-cem-render-scope"
                ) {
                    continue;
                }
                out.push(' ');
                out.push_str(&name.local_name);
                out.push_str("=\"");
                escape(&attribute.value, true, out);
                out.push('"');
            }
            out.push('>');
            if !matches!(
                tag,
                "area"
                    | "base"
                    | "br"
                    | "col"
                    | "embed"
                    | "hr"
                    | "img"
                    | "input"
                    | "link"
                    | "meta"
                    | "param"
                    | "source"
                    | "track"
                    | "wbr"
            ) {
                for id in &node.children {
                    write_source(tree, *id, out, depth + 1)?;
                }
                out.push_str("</");
                out.push_str(tag);
                out.push('>');
            }
        }
        _ => return Err(()),
    }
    if out.len() > LIMIT {
        return Err(());
    }
    Ok(())
}

fn escape(value: &str, attribute: bool, out: &mut String) {
    for character in value.chars() {
        match character {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '\u{a0}' => out.push_str("&nbsp;"),
            '"' if attribute => out.push_str("&quot;"),
            _ => out.push(character),
        }
    }
}
