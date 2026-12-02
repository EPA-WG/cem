//! Package-owned demo participant. Only the page coordinator can select it.
use crate::{
    eval::{AtomValue, Item, ItemStream, RetainedCemNode},
    render::{compile_template, CompileTemplateOptions, RenderPlan, RenderPlanNode},
    retained_template::RetainedTemplate,
    ssr_browser_resources::SourceReceipt,
    ssr_island::PreparedInlineIsland,
    ssr_preparation::{check, problem, InlineDefinition},
};
use cem_ml::{
    content_cache::ContentHash,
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
use std::{collections::BTreeMap, sync::Arc};

pub(crate) const TAG: &str = "cem-demo-element";
pub(crate) const SOURCE_ATTRIBUTE: &str = "data-cem-ssr-demo-source";
pub(crate) const MAX_SOURCE_BYTES: usize = 32 * 1024;
pub(crate) const PROFILE: (&str, &str) = ("data-cem-ssr-demo-profile", "cem-demo-element/1");
const VERSION: &str = "0.1.1";
const REGIONS: &[&str] = &["legend", "description", "text", "demo", "status"];

#[derive(Debug)]
pub(crate) struct AuthoredLayout {
    source: RetainedCemNode,
    regions: Vec<(&'static str, Option<RetainedCemNode>)>,
}

fn authored_layout(payload: &[RetainedCemNode]) -> Result<AuthoredLayout, &'static str> {
    let mut source = None;
    let mut regions = Vec::new();
    for root in payload {
        let tree = root.owner();
        let id = root.node_id();
        let node = tree.node(id).unwrap();
        if node.kind == CemTreeNodeKind::Text && node.value.trim().is_empty() {
            continue;
        }
        let attr = |name| super::ssr_page::attr(tree, id, name);
        let slot = attr("slot");
        if super::ssr_page::html(tree, id, "template") {
            let admitted = node.attributes.iter().all(|id| {
                let attribute = tree.node(*id).unwrap();
                let name = attribute.name.as_ref().unwrap();
                name.namespace_uri.is_empty()
                    && matches!(
                        (name.local_name.as_str(), attribute.value.as_str()),
                        ("type", "text/html") | ("slot", "source")
                    )
            });
            if source.is_some() || !admitted {
                return Err("An authored demo requires a single supported source template");
            }
            source = Some(root.clone());
            regions.push(("source", None));
            continue;
        }
        let region = REGIONS
            .iter()
            .copied()
            .find(|name| Some(*name) == slot.as_deref())
            .ok_or("Authored demo children require a supported named region")?;
        if node.kind != CemTreeNodeKind::Element
            || attr("data-cem-demo-region").is_some()
            || regions.iter().any(|(name, _)| *name == region)
        {
            return Err("Duplicate or invalid authored demo region");
        }
        regions.push((region, Some(root.clone())));
    }
    let source = source.ok_or("Authored demo regions require a direct source template")?;
    for region in REGIONS {
        if regions.iter().any(|(name, _)| name == region) {
            continue;
        }
        let position = match *region {
            "legend" => 0,
            "description" => {
                1 + regions
                    .iter()
                    .position(|(name, _)| *name == "legend")
                    .unwrap()
            }
            _ => regions
                .iter()
                .position(|(name, _)| *name == "source")
                .unwrap(),
        };
        regions.insert(position, (region, None));
    }
    regions.retain(|(name, _)| *name != "source");
    Ok(AuthoredLayout { source, regions })
}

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
    read: Option<&mut crate::ssr_page::SsrResourceReader<'_>>,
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
    let src = attr("src");
    let layout = if island.payload_envelope().is_none()
        && island
            .payload()
            .iter()
            .any(|node| super::ssr_page::html(tree, node.node_id(), "template"))
    {
        Some(authored_layout(island.payload()).map_err(fail)?)
    } else {
        None
    };
    let envelope = island
        .payload_envelope()
        .or_else(|| layout.as_ref().map(|layout| &layout.source));
    if ["source", "text"].iter().any(|name| attr(name).is_some())
        || envelope.is_some_and(|envelope| {
            super::ssr_page::attr(tree, envelope.node_id(), "type")
                .is_some_and(|value| value != "text/html")
        })
    {
        return Err(fail(
            "Overridden and typed template sources need separate admission",
        ));
    }
    if src.is_none() && envelope.is_none() {
        return Err(fail(
            "The demo SSR profile requires one direct inline template or an external source",
        ));
    }
    let authored_source = layout.as_ref().map(|layout| {
        tree.node(layout.source.node_id())
            .unwrap()
            .children
            .iter()
            .map(|id| RetainedCemNode::new(tree.clone(), *id).unwrap())
            .collect::<Vec<_>>()
    });
    let source_roots = authored_source
        .as_deref()
        .unwrap_or_else(|| island.payload());
    if src.is_some()
        && source_roots.iter().any(|node| {
            let node = tree.node(node.node_id()).unwrap();
            node.kind != CemTreeNodeKind::Text || !node.value.trim().is_empty()
        })
    {
        return Err(fail("An external SSR demo requires an empty source input"));
    }
    let anchor = envelope
        .cloned()
        .unwrap_or_else(|| RetainedCemNode::new(tree.clone(), host).unwrap());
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
    let receipt = if let Some(src) = src {
        let mime = if language == "html" {
            "text/html"
        } else {
            "text/cem-ml"
        };
        let request = crate::ssr_page::ssr_resource::public_read_request(page, &src, None, mime)
            .ok_or_else(|| fail("External demos require an exact public source URL"))?;
        let read = read.ok_or_else(|| fail("External demos require an explicit SSR reader"))?;
        let usage = page.usage();
        let limit = (page.policy().max_total_bytes - usage.total_bytes).min(MAX_SOURCE_BYTES as u64)
            as usize;
        if limit == 0 || usage.resources >= page.policy().max_resources {
            return Err(fail("External demo source exceeds the read budget"));
        }
        let origin = tree.node_source_map(host);
        let (response, _buffer) =
            read(&request, limit, origin.as_ref()).map_err(|error| fail(&error))?;
        if response.uri != request.uri
            || response.bytes.len() > limit
            || response
                .content_type
                .as_deref()
                .map(cem_ml::schema::registry::content_type_essence)
                .as_deref()
                != Some(mime)
        {
            return Err(fail(
                "External demo requires the exact URL and media type response",
            ));
        }
        let receipt = SourceReceipt::new(
            &request.uri,
            mime,
            response.bytes.len(),
            &ContentHash::from_blake3(&response.bytes),
        );
        source = String::from_utf8(response.bytes)
            .map_err(|_| fail("External demo source must be UTF-8"))?;
        Some(receipt)
    } else {
        for root in source_roots {
            if language == "cem-ml"
                && tree.node(root.node_id()).unwrap().kind != CemTreeNodeKind::Text
            {
                return Err(fail("A CEM-ML demo template must contain text"));
            }
            write_source(tree, root.node_id(), &mut source, 0)
                .map_err(|()| fail("Demo source exceeds the passive HTML serialization profile"))?;
        }
        None
    };
    check(page, control)?;
    let markup = cem_ml::api::source_highlight::highlight_source_fragment(&source, content_type);
    let fragment = |markup: &str| fragment_items(markup).map_err(|error| fail(&error));
    let highlight = fragment(&markup)?;
    let live = if attr("demo").as_deref() == Some("false") {
        vec![]
    } else if language == "html" && receipt.is_some() {
        fragment(&source)?
    } else if language == "html" {
        source_roots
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
    let highlight = html_projection(highlight, &anchor, None, control)
        .map_err(|()| fail("Demo highlight cannot enter its HTML output range"))?;
    let base = receipt
        .as_ref()
        .filter(|_| language == "html")
        .map(|receipt| receipt.url.as_str());
    let mut nodes = project_fragment(live, &anchor, control)
        .map_err(|()| fail("Live demo cannot enter its HTML output range"))?;
    normalize_fragment(&mut nodes, base.and_then(|base| url::Url::parse(base).ok()).as_ref());
    let registry = live_registry(
        &mut nodes, island.instance_id(),
        (receipt.is_none() && language == "html").then_some(source_roots),
    ).map_err(fail)?;
    let live = crate::eval::output::output_nodes_with_source(nodes, anchor);
    check(page, control)?;
    let string = |value: String| ItemStream::once(Item::Atomic(AtomValue::String(value)));
    let boolean = |value| ItemStream::once(Item::Atomic(AtomValue::Boolean(value)));
    if let Some(receipt) = receipt {
        island.record_demo_source(receipt)?;
    }
    island.demo_layout = layout;
    island.demo_registry = registry;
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

#[derive(Debug)]
pub(crate) struct LiveRegistry {
    pub(crate) name: String,
    pub(crate) declarations: BTreeMap<String, AstNodeId>,
}

/// Activate declarations only at the direct root of an admitted live sample.
/// The canonical source and any declarations inside inert templates stay inert.
fn live_registry(
    nodes: &mut Vec<RenderPlanNode>,
    instance: &str,
    source_roots: Option<&[RetainedCemNode]>,
) -> Result<Option<LiveRegistry>, &'static str> {
    let Some(source_map) = nodes.iter().find_map(|node| match node {
        RenderPlanNode::Element { tag, source_map, .. } if tag == "cem-element" => Some(source_map.clone()),
        _ => None,
    }) else {
        return Ok(None);
    };
    let mut declarations = BTreeMap::new();
    if let Some(roots) = source_roots {
        for root in roots {
            let tree = root.owner();
            let id = root.node_id();
            if super::ssr_page::html(tree, id, "cem-element") {
                let tag = super::ssr_page::attr(tree, id, "tag").ok_or("A demo-local declaration requires a tag")?;
                if declarations.insert(tag, id).is_some() {
                    return Err("Demo-local declaration tags must be unique");
                }
            }
        }
    }
    if declarations.is_empty() {
        return Err("Demo-local declarations require an inline HTML source");
    }
    let name = format!("{}{instance}", super::ssr_page::DEMO_REGISTRY_PREFIX);
    if !cem_ml::validation::html::is_cem_declaration_registry("div", &name) {
        return Err("Invalid demo registry identity");
    }
    let children = std::mem::take(nodes);
    nodes.push(RenderPlanNode::Element {
        tag: "div".into(),
        namespace: Some(HTML_NAMESPACE_URI.into()),
        qualified_name: None,
        attributes: vec![crate::instance_island::construct::attribute(
            crate::ssr_page::REGISTRY_ATTRIBUTE, &name, &source_map,
        )],
        children,
        source_map,
    });
    Ok(Some(LiveRegistry { name, declarations }))
}

fn html_projection(
    items: Vec<Item>,
    envelope: &RetainedCemNode,
    base: Option<&str>,
    control: &OperationControl,
) -> Result<ItemStream, ()> {
    let mut nodes = project_fragment(items, envelope, control)?;
    normalize_fragment(
        &mut nodes,
        base.and_then(|base| url::Url::parse(base).ok()).as_ref(),
    );
    Ok(crate::eval::output::output_nodes_with_source(
        nodes,
        envelope.clone(),
    ))
}

fn project_fragment(
    items: Vec<Item>,
    envelope: &RetainedCemNode,
    control: &OperationControl,
) -> Result<Vec<RenderPlanNode>, ()> {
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
    let resolved = crate::render::project_render_plan_with_control(
        &plan,
        crate::eval::QueryContextScope(0),
        &crate::instance_island::LIMITS,
        control,
        ROOT_EXECUTION_SCOPE_ID,
    )
    .map_err(|_| ())?;
    Ok(resolved.nodes)
}

pub(crate) fn apply_authored_regions(
    layout: &AuthoredLayout,
    nodes: &mut Vec<RenderPlanNode>,
    control: &OperationControl,
) -> Result<(), ()> {
    use crate::instance_island::construct::attribute;
    let mut defaults = std::mem::take(nodes);
    for (name, authored) in &layout.regions {
        let index = defaults
            .iter()
            .position(|node| match node {
                RenderPlanNode::Element { attributes, .. } => attributes
                    .iter()
                    .any(|attr| attr.name == "slot" && attr.value == *name),
                _ => false,
            })
            .ok_or(())?;
        let standard = defaults.remove(index);
        let Some(authored) = authored else {
            nodes.push(standard);
            continue;
        };
        let mut wrapper = project_fragment(vec![authored.query_item()], authored, control)?;
        normalize_fragment(&mut wrapper, None);
        let [RenderPlanNode::Element {
            attributes,
            children,
            source_map,
            ..
        }] = wrapper.as_mut_slice()
        else {
            return Err(());
        };
        let RenderPlanNode::Element {
            children: content, ..
        } = standard
        else {
            return Err(());
        };
        if !matches!(*name, "legend" | "description") || !content.is_empty() {
            *children = content;
        }
        if *name == "status" {
            attributes.retain(|a| !matches!(a.name.as_str(), "role" | "aria-live"));
            attributes.extend([
                attribute("role", "status", source_map),
                attribute("aria-live", "polite", source_map),
            ]);
        }
        nodes.extend(wrapper);
    }
    Ok(())
}

fn normalize_fragment(nodes: &mut [RenderPlanNode], base: Option<&url::Url>) {
    for node in nodes {
        if let RenderPlanNode::Element {
            tag,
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
            if let Some(base) = base {
                for attribute in attributes.iter_mut() {
                    if matches!(
                        (tag.as_str(), attribute.name.as_str()),
                        ("a" | "area" | "base" | "link", "href")
                            | (
                                "audio"
                                    | "embed"
                                    | "iframe"
                                    | "img"
                                    | "input"
                                    | "script"
                                    | "source"
                                    | "track"
                                    | "video",
                                "src"
                            )
                            | ("blockquote" | "del" | "ins" | "q", "cite")
                            | ("button" | "input", "formaction")
                            | ("form", "action")
                            | ("object", "data")
                            | ("video", "poster")
                    ) {
                        if let Ok(url) = base.join(&attribute.value) {
                            attribute.value = url.to_string();
                            attribute.value_stream = ItemStream::once(Item::Atomic(
                                AtomValue::String(attribute.value.clone()),
                            ));
                        }
                    }
                }
            }
            normalize_fragment(children, (tag != "template").then_some(base).flatten());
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
