//! One controlled render/application pass over a prepared native inline island.
use crate::{render::RenderPlan, ssr_island::PreparedInlineIsland};
use cem_ml::{
    diagnostics::Diagnostic, operation_control::OperationControl,
    parser::tree_apply::CemTreeApplication, ssr_artifact::CemSsrPageArtifact,
};
use std::sync::Arc;
#[derive(Debug)]
pub struct AppliedInlineDce {
    input: Arc<PreparedInlineIsland>,
    page: CemSsrPageArtifact,
    plan: Arc<RenderPlan>,
    projected: Arc<RenderPlan>,
    application: CemTreeApplication,
    committed: Arc<crate::instance_island::host_commit::CommittedHostIsland>,
}
impl AppliedInlineDce {
    pub fn committed_island(&self) -> &crate::instance_island::host_commit::CommittedHostIsland {
        &self.committed
    }

    pub fn input(&self) -> &Arc<PreparedInlineIsland> {
        &self.input
    }
    pub fn page(&self) -> &CemSsrPageArtifact {
        &self.page
    }
    pub fn plan(&self) -> &Arc<RenderPlan> {
        &self.plan
    }
    pub fn projected_plan(&self) -> &Arc<RenderPlan> {
        &self.projected
    }
    pub fn application(&self) -> &CemTreeApplication {
        &self.application
    }
}
pub fn render_and_apply_inline_dce(
    input: PreparedInlineIsland,
    control: &OperationControl,
) -> Result<AppliedInlineDce, Vec<Diagnostic>> {
    use crate::{
        eval::QueryContextScope,
        render,
        ssr_preparation::{check, problem},
    };
    use cem_ml::{
        operation_control::ROOT_EXECUTION_SCOPE_ID,
        parser::tree_apply::{apply_elements, CemChildEditMode, CemElementEdit, CemElementPatch},
        value::{CemReference, CemValueNode},
    };
    let page = input.prepared().page();
    let source = &input.prepared().elements().tree;
    let instance = input.prepared().instance_node();
    let fail = |code, message| problem(page, Some(source), Some(instance), code, message);
    check(page, control)?;
    if input
        .prepared()
        .lifecycle_control
        .as_ref()
        .is_some_and(|original| !original.same_operation(control))
    {
        return Err(fail(
            "cem.ssr.participant_operation_stale",
            "Participant preparation belongs to the original operation",
        ));
    }
    if input.prepared().stylesheet_coordination && input.coordinated_css.is_none() {
        return Err(fail(
            "cem.ssr.css_unprepared",
            "Stylesheets require a complete current native closure batch",
        ));
    }
    if let Some(css) = &input.coordinated_css {
        css.check(control).map_err(|_| {
            fail(
                "cem.ssr.css_closure_stale",
                "Stylesheet closure batch is stale or belongs to another operation",
            )
        })?;
    }
    if input
        .bindings()
        .native_payload_source
        .as_ref()
        .is_some_and(|source| !source.matches_operation(control))
    {
        return Err(fail(
            "cem.ssr.payload_source_stale",
            "CEM-ML source admission belongs to the original operation",
        ));
    }
    if let Some(css) = &input.css {
        css.check(control).map_err(|_| {
            fail(
                "cem.ssr.css_closure_stale",
                "Instance stylesheet closure is not current for this operation",
            )
        })?;
    }
    input
        .prepared()
        .elements()
        .validate_html_text_projection()
        .map_err(|_| {
            fail(
                "cem.ssr.source_projection_unsupported",
                "Source text requires an unsupported HTML decoding profile",
            )
        })?;
    let mut usage = page.usage();
    usage.render_passes = usage
        .render_passes
        .checked_add(1)
        .ok_or_else(|| fail("cem.ssr.settle_budget", "Render count overflow"))?;
    if usage.render_passes > page.policy().max_render_passes {
        return Err(fail("cem.ssr.settle_budget", "No render pass remains"));
    }
    usage.resources = usage
        .resources
        .checked_add(
            input
                .coordinated_css
                .as_ref()
                .map_or(input.instance_stylesheets().len() as u32, |css| {
                    css.resources
                }),
        )
        .filter(|count| *count <= page.policy().max_resources)
        .ok_or_else(|| {
            fail(
                "cem.ssr.settle_budget",
                "Instance stylesheet resource budget exceeded",
            )
        })?;
    if let Some(css) = &input.coordinated_css {
        usage.total_bytes = usage
            .total_bytes
            .checked_add(css.bytes)
            .filter(|n| *n <= page.policy().max_total_bytes)
            .ok_or_else(|| {
                fail(
                    "cem.ssr.settle_budget",
                    "Stylesheet aggregate byte budget exceeded",
                )
            })?;
    }
    let plan = render::render_compiled_template_with_control(
        input.prepared().declaration_owner().artifact(),
        input.bindings(),
        control,
        ROOT_EXECUTION_SCOPE_ID,
    );
    check(page, control)?;
    if plan
        .diagnostics
        .iter()
        .any(|d| d.severity.is_hard_violation())
    {
        let mut errors = fail(
            "cem.ssr.render_failed",
            "Native retained template evaluation failed",
        );
        errors.extend(
            plan.diagnostics
                .iter()
                .filter(|d| d.severity.is_hard_violation())
                .take(255)
                .cloned(),
        );
        return Err(errors);
    }
    let plan = Arc::new(plan);
    let anchor = crate::eval::RetainedCemNode::new(source.clone(), instance).unwrap();
    let committed = match crate::instance_island::host_commit::prepare_host_commit_with_stylesheets(
        input.template(),
        anchor.clone(),
        input.instance_id(),
        &plan.host_attribute_updates,
        control,
        input.bindings().native_payload_source.as_ref(),
        input.coordinated_css.as_deref(),
    ) {
        Ok(state) => Arc::new(state),
        Err(error) => {
            check(page, control)?;
            return Err(fail(
                if error == crate::instance_island::BOUNDS {
                    "cem.ssr.host_commit_bounds"
                } else {
                    "cem.ssr.host_commit_refused"
                },
                "Shared canonical host/island commit refused",
            ));
        }
    };
    check(page, control)?;
    let limits = crate::instance_island::LIMITS;
    let plan_with_ids = render::project_element_reference_ids(
        &plan,
        input.instance_id(),
        &limits,
        control,
        ROOT_EXECUTION_SCOPE_ID,
    )
    .map_err(|e| e.diagnostics)?;
    let mut projected = render::project_render_plan_with_control(
        &plan_with_ids,
        QueryContextScope(0),
        &limits,
        control,
        ROOT_EXECUTION_SCOPE_ID,
    )
    .map_err(|e| fail(e.code(), "Native render projection refused"))?;
    if let Some(css) = &input.css {
        css.strip_sources(&mut projected.nodes);
    }
    if let Some(css) = &input.coordinated_css {
        css.strip_sources(&mut projected.nodes);
    }
    if let Some(layout) = &input.demo_layout {
        crate::ssr_demo::apply_authored_regions(layout, &mut projected.nodes, control)
            .map_err(|()| fail("cem.ssr.demo_profile", "Authored demo region projection refused"))?;
    }
    consume_render_keys(&mut projected.nodes).map_err(|(code, message)| fail(code, message))?;
    normalize_ssr_text(&mut projected.nodes);
    let mut registry = input.prepared().registered_participants.as_deref().cloned();
    if let Some(demo) = &input.demo_registry {
        registry.get_or_insert_with(Default::default).extend(demo.declarations.keys().cloned());
    }
    admit_output_region(
        &mut projected.nodes,
        false,
        registry.as_ref(),
        input.demo_registry.as_ref().map(|demo| demo.name.as_str()),
        false,
    )
    .map_err(|_| {
        fail(
            "cem.ssr.output_profile_unsupported",
            "Generated output requires an unsupported participant, capability or HTML profile",
        )
    })?;
    let anchor = crate::eval::RetainedCemNode::new(source.clone(), instance).unwrap();
    let roots =
        crate::eval::output::output_nodes_with_source(projected.nodes.clone(), anchor).items;
    crate::instance_island::admit_payload_roots(&roots, control).map_err(|_| {
        fail(
            "cem.ssr.output_profile_unsupported",
            "Generated payload/source or sensitive-input admission refused",
        )
    })?;
    check(page, control)?;
    let boundary_source = source.node_source_map(instance).unwrap_or_default();
    let island = render::RenderPlan {
        nodes: vec![CemValueNode::Reference {
            reference: CemReference::new(vec![committed.template().clone()]),
            source_map: boundary_source.clone(),
        }],
        host_attribute_updates: vec![],
        diagnostics: vec![],
    };
    let island = render::project_render_plan_with_control(
        &island,
        QueryContextScope(0),
        &limits,
        control,
        ROOT_EXECUTION_SCOPE_ID,
    )
    .map_err(|e| fail(e.code(), "Canonical island projection refused"))?;
    if island.nodes.len() != 1 {
        return Err(fail(
            "cem.ssr.island_projection_invalid",
            "Expected exactly one projected island template",
        ));
    }
    let mut children = island.nodes;
    children.push(CemValueNode::Comment {
        text: "cem-render-start".into(),
        source_map: boundary_source.clone(),
    });
    children.extend(projected.nodes.iter().cloned());
    children.push(CemValueNode::Comment {
        text: "cem-render-end".into(),
        source_map: boundary_source,
    });
    if let Some(css) = &input.css {
        css.check(control).map_err(|_| {
            fail(
                "cem.ssr.css_closure_stale",
                "Instance stylesheet closure is no longer current",
            )
        })?;
        children.extend(css.output().map_err(|_| {
            fail(
                "cem.ssr.css_closure_refused",
                "Native instance stylesheet output refused",
            )
        })?);
    }
    let declaration_styles = if let Some(css) = &input.coordinated_css {
        css.check(control).map_err(|_| {
            fail(
                "cem.ssr.css_closure_stale",
                "Stylesheet batch is no longer current",
            )
        })?;
        children.extend(css.instance_output().map_err(|_| {
            fail(
                "cem.ssr.css_closure_refused",
                "Instance stylesheet publication refused",
            )
        })?);
        css.declaration_output(
            &source
                .node_source_map(input.prepared().declaration_node())
                .unwrap_or_default(),
        )
        .map_err(|_| {
            fail(
                "cem.ssr.css_closure_refused",
                "Declaration stylesheet publication refused",
            )
        })?
    } else {
        vec![]
    };
    let declaration = input.prepared().declaration_node();
    if input.coordinated_css.is_some() {
        usage.wall_time_ms = control
            .active_elapsed_ms(ROOT_EXECUTION_SCOPE_ID)
            .map_err(|_| {
                fail(
                    "cem.ssr.settle_budget",
                    "Stylesheet elapsed accounting failed",
                )
            })?;
    }
    let page = page.clone();
    let source = source.clone();
    let input = Arc::new(input);
    let projected = Arc::new(projected);
    let retained: Arc<dyn std::any::Any + Send + Sync> = Arc::new((
        input.clone(),
        plan.clone(),
        projected.clone(),
        committed.clone(),
    ));
    let mut patches = vec![CemElementPatch {
        target: instance,
        edit: CemElementEdit {
            children: Arc::new(children),
            attributes: committed.writes().clone(),
        },
        children: CemChildEditMode::Replace,
    }];
    if !declaration_styles.is_empty() {
        patches.push(CemElementPatch {
            target: declaration,
            edit: CemElementEdit {
                children: Arc::new(declaration_styles),
                attributes: Arc::new(vec![]),
            },
            children: CemChildEditMode::Append,
        });
    }
    let application = apply_elements(
        source.clone(),
        instance,
        patches,
        retained,
        cem_ml::value::artifact::CemValueArtifactLimits {
            max_bytes: 16 * 1024 * 1024,
            max_values: 65_536,
            max_depth: 64,
        },
        control,
    )
    .map_err(|e| {
        crate::ssr_preparation::problem(
            &page,
            None,
            None,
            &e.code,
            "Native CEM AST replacement refused",
        )
    })?;
    check(&page, control)?;
    if let Some(css) = &input.coordinated_css {
        css.check(control).map_err(|_| {
            crate::ssr_preparation::problem(
                &page,
                Some(&source),
                Some(instance),
                "cem.ssr.css_closure_stale",
                "Stylesheet authority or elapsed budget changed during native application",
            )
        })?;
        usage.wall_time_ms = control
            .active_elapsed_ms(ROOT_EXECUTION_SCOPE_ID)
            .map_err(|_| {
                crate::ssr_preparation::problem(
                    &page,
                    Some(&source),
                    Some(instance),
                    "cem.ssr.settle_budget",
                    "Stylesheet elapsed accounting failed",
                )
            })?;
    }
    let page = page
        .into_applied_dom(&application, usage, plan.diagnostics.clone())
        .map_err(|e| {
            crate::ssr_preparation::problem(
                input.prepared().page(),
                None,
                None,
                e.code(),
                "Native partial artifact refused application",
            )
        })?;
    Ok(AppliedInlineDce {
        input,
        page,
        plan,
        projected,
        application,
        committed,
    })
}
/// Match the HTML DOM and retained tree text topology. Template emission
/// can separate text around compile-time declarations which produce no nodes.
pub(crate) fn normalize_ssr_text(nodes: &mut Vec<crate::render::RenderPlanNode>) {
    use crate::render::RenderPlanNode;
    let mut normalized = Vec::with_capacity(nodes.len());
    for mut node in std::mem::take(nodes) {
        match &mut node {
            RenderPlanNode::Text { text, .. } if text.is_empty() => continue,
            RenderPlanNode::Text { text, .. } => {
                if let Some(RenderPlanNode::Text { text: previous, .. }) = normalized.last_mut() {
                    previous.push_str(text);
                    continue;
                }
            }
            RenderPlanNode::Element { children, .. } => normalize_ssr_text(children),
            _ => {}
        }
        normalized.push(node);
    }
    *nodes = normalized;
}

pub(crate) fn admit_output_mode(
    nodes: &mut [crate::render::RenderPlanNode],
    inert: bool,
    registry: Option<&std::collections::BTreeSet<String>>,
) -> Result<(), ()> {
    admit_output_region(nodes, inert, registry, None, false)
}

// The browser independently evaluates the retained template to bind its
// render IDs during hydration. The directive must not enter server HTML.
pub(crate) fn consume_render_keys(nodes: &mut [crate::render::RenderPlanNode]) -> Result<(), (&'static str, &'static str)> {
    use crate::render::{RenderPlanNode, RENDER_KEY_ATTRIBUTE};
    use cem_ml::source_map::TransformKind;
    use std::collections::{BTreeMap, BTreeSet};

    let key_of = |attributes: &[crate::render::RenderPlanAttribute]| {
        attributes.iter().position(|attribute| attribute.name == RENDER_KEY_ATTRIBUTE
            && attribute.namespace.is_none())
    };
    // Only keyed groups need a provenance pass. Unkeyed groups keep their
    // ordinary serialization and avoid hashing all source maps.
    if nodes.iter().any(|node| matches!(node, RenderPlanNode::Element { attributes, .. } if key_of(attributes).is_some())) {
        let mut keys = BTreeSet::new();
        let mut sites = BTreeMap::new();
        for node in nodes.iter() {
            let RenderPlanNode::Element { tag, namespace, attributes, source_map, .. } = node else { continue; };
            if source_map.frames.iter().any(|frame| matches!(&frame.transform,
                TransformKind::SourceBoundary { uri } if uri.starts_with("cem-dom://"))) { continue; }
            let key = key_of(attributes).map(|index| &attributes[index].value);
            let site = (tag, namespace, serde_json::to_string(source_map)
                .map_err(|_| ("cem.render.key_source", "Could not identify the keyed output site"))?);
            if sites.insert(site, key.is_some()).is_some_and(|previous| previous != key.is_some()) {
                return Err(("cem.render.key_missing", "All sibling outputs from a keyed template site require a render key"));
            }
            if let Some(key) = key {
                if key.trim().is_empty() || key.encode_utf16().count() > 256 {
                    return Err(("cem.render.key_invalid", "A render key must be nonempty text of at most 256 UTF-16 units"));
                }
                if !keys.insert(key) {
                    return Err(("cem.render.key_duplicate", "Render keys must be unique among siblings"));
                }
            }
        }
    }
    for node in nodes {
        if let RenderPlanNode::Element { attributes, children, .. } = node {
            attributes.retain(|attribute| attribute.name != RENDER_KEY_ATTRIBUTE);
            consume_render_keys(children)?;
        }
    }
    Ok(())
}

fn admit_output_region(
    nodes: &mut [crate::render::RenderPlanNode],
    inert: bool,
    registry: Option<&std::collections::BTreeSet<String>>,
    demo_registry: Option<&str>,
    demo_declaration: bool,
) -> Result<(), ()> {
    use cem_ml::schema::registry::HTML_NAMESPACE_URI;
    const XMLNS_NAMESPACE_URI: &str = "http://www.w3.org/2000/xmlns/";
    use cem_ml::value::CemValueNode;
    for node in nodes {
        match node {
            CemValueNode::Element {
                tag,
                namespace,
                qualified_name,
                attributes,
                children,
                ..
            } => {
                let mut demo_owner = false;
                for attribute in attributes.iter() {
                    if attribute.name == crate::ssr_page::SSR_REGISTRY_ATTRIBUTE {
                        return Err(());
                    }
                    if attribute.name == crate::ssr_page::REGISTRY_ATTRIBUTE {
                        if inert || tag != "div" || demo_registry != Some(attribute.value.as_str()) {
                            return Err(());
                        }
                        demo_owner = true;
                    }
                }
                if let Some(ns) = namespace.as_deref().filter(|ns| *ns != HTML_NAMESPACE_URI) {
                    if qualified_name
                        .as_deref()
                        .is_some_and(|q| q.rsplit(':').next() != Some(tag.as_str()))
                        || attributes.iter().any(|a| {
                            a.contract.is_some()
                                || a.qualified_name
                                    .as_deref()
                                    .is_some_and(|q| q.rsplit(':').next() != Some(a.name.as_str()))
                        })
                    {
                        return Err(());
                    }
                    let pairs = attributes
                        .iter()
                        .map(|a| {
                            (
                                a.namespace.as_deref().unwrap_or(""),
                                a.name.as_str(),
                                a.value.as_str(),
                            )
                        })
                        .collect::<Vec<_>>();
                    cem_ml::validation::html::validate_passive_foreign_projection(
                        ns,
                        tag,
                        &pairs,
                        children.iter().any(|node| {
                            matches!(node, CemValueNode::Element { .. })
                                || matches!(node,CemValueNode::Text{text,..} if text.contains('<'))
                        }),
                    )
                    .map_err(|_| ())?;
                    admit_output_region(children, inert, registry, None, false)?;
                    continue;
                }
                if qualified_name
                    .as_ref()
                    .is_some_and(|name| name.contains(':'))
                {
                    return Err(());
                }
                *namespace = Some(HTML_NAMESPACE_URI.into());
                if attributes.iter().any(|a| {
                    a.namespace
                        .as_deref()
                        .is_some_and(|ns| !ns.is_empty() && ns != XMLNS_NAMESPACE_URI)
                        || a.contract.is_some()
                }) {
                    return Err(());
                }
                let pairs = attributes
                    .iter()
                    .map(|a| (a.name.as_str(), a.value.as_str()))
                    .collect::<Vec<_>>();
                if inert && tag == "style" {
                    cem_ml::validation::html::validate_passive_html_attributes(tag, &pairs)
                        .map_err(|_| ())?;
                } else if (tag == "cem-element" && demo_declaration)
                    || (tag != "cem-element" && registry.is_some_and(|registry| registry.contains(tag)))
                {
                    cem_ml::validation::html::validate_passive_html_attributes(tag, &pairs)
                        .map_err(|_| ())?;
                } else {
                    cem_ml::validation::html::validate_passive_html_projection(tag, &pairs)
                        .map_err(|_| ())?;
                }
                const VOID: &[&str] = &[
                    "area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta",
                    "param", "source", "track", "wbr",
                ];
                if VOID.contains(&tag.as_str()) && !children.is_empty() {
                    return Err(());
                }
                admit_output_region(
                    children, inert || tag == "template", registry,
                    if demo_owner { None } else { demo_registry }, demo_owner,
                )?;
            }
            CemValueNode::Text { .. } | CemValueNode::Comment { .. } => {}
            _ => return Err(()),
        }
    }
    Ok(())
}
