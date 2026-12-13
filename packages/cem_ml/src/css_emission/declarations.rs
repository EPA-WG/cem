//! Direct declaration fragments. Resource URLs and nested rules still require
//! full managed compilation; these fragments are not installable stylesheets.
use std::collections::BTreeMap;

use super::{
    components, components_with, diagnostic, resources::ResourceRewriter, selectors::ident,
    CssEmissionDiagnostic,
};
use crate::{
    css_resources::{attribute, named, CssResourcePlan},
    parser::{
        tree::{CemTreeRange, RetainedCemTree},
        AstNodeId,
    },
    source_map::SourceMapStack,
};

#[derive(Debug)]
pub struct CssEmittedDeclaration {
    pub node_id: AstNodeId,
    pub text: String,
    pub source: SourceMapStack,
    pub range: CemTreeRange,
}

#[derive(Debug, Default)]
pub struct CssRuleDeclarations {
    pub declarations: Vec<CssEmittedDeclaration>,
    pub diagnostics: Vec<CssEmissionDiagnostic>,
    /// Nested rules/at-rules/imports are not silently flattened or discarded.
    /// The complete compiler must traverse the original rule's child order;
    /// never concatenate declaration fragments across these deferred children.
    pub deferred_children: Vec<AstNodeId>,
}

/// Emit direct declarations for a retained style rule, for both declaration and
/// instance CSS. Suppress !important and recovered value tokens. Ordinary value
/// grammar remains browser-owned. URL tokens are still authored/unresolved; the
/// caller must rewrite resources and compile deferred children before use.
/// Raw declaration @value is metadata, never a serialization fallback.
pub fn emit_css_rule_declarations(
    tree: &RetainedCemTree,
    rule: AstNodeId,
) -> Result<CssRuleDeclarations, CssEmissionDiagnostic> {
    emit_declarations(tree, rule, None, DeclarationContext::Style, None, false)
}

/// Emit explicit external URLs using a context-specific resolution plan. Local
/// fragments remain authored; no ID binding/substitution or fetch is performed.
/// Failed external resolutions suppress the containing declaration with a source
/// diagnostic. Missing/inconsistent plan entries are errors, never raw fallback.
/// The plan owns the tree, so node IDs cannot be applied to a different tree.
/// Like the unresolved helper, this is not a complete installable stylesheet.
pub fn emit_css_rule_declarations_with_resources(
    plan: &CssResourcePlan,
    rule: AstNodeId,
) -> Result<CssRuleDeclarations, CssEmissionDiagnostic> {
    emit_style_declarations(plan, rule, None, false)
}

/// Emit resolved declarations with a compiler-owned original-to-scoped animation
/// symbol map. Dynamic/unsupported animation references are suppressed with source
/// diagnostics; !important and recovery policy applies before name rewriting.
/// An empty map preserves external static names while still checking typed slots.
pub fn emit_css_rule_declarations_with_symbols(
    plan: &CssResourcePlan,
    rule: AstNodeId,
    names: &BTreeMap<String, String>,
) -> Result<CssRuleDeclarations, CssEmissionDiagnostic> {
    emit_style_declarations(plan, rule, Some(names), false)
}

pub(super) fn emit_style_declarations(
    plan: &CssResourcePlan,
    rule: AstNodeId,
    names: Option<&BTreeMap<String, String>>,
    forced_colors: bool,
) -> Result<CssRuleDeclarations, CssEmissionDiagnostic> {
    let resources = ResourceRewriter::new(plan)?;
    emit_declarations(
        &plan.tree,
        rule,
        Some(&resources),
        DeclarationContext::Style,
        names,
        forced_colors,
    )
}

pub(super) fn emit_group_declarations(
    plan: &CssResourcePlan,
    container: AstNodeId,
    names: Option<&BTreeMap<String, String>>,
    forced_colors: bool,
) -> Result<CssRuleDeclarations, CssEmissionDiagnostic> {
    let resources = ResourceRewriter::new(plan)?;
    emit_declarations(
        &plan.tree,
        container,
        Some(&resources),
        DeclarationContext::Group,
        names,
        forced_colors,
    )
}

pub(super) fn emit_keyframe_declarations(
    plan: &CssResourcePlan,
    rule: AstNodeId,
) -> Result<CssRuleDeclarations, CssEmissionDiagnostic> {
    let resources = ResourceRewriter::new(plan)?;
    emit_declarations(
        &plan.tree,
        rule,
        Some(&resources),
        DeclarationContext::Keyframe,
        None,
        false,
    )
}

#[derive(Clone, Copy)]
enum DeclarationContext {
    Style,
    Group,
    Keyframe,
}

fn emit_declarations(
    tree: &RetainedCemTree,
    rule: AstNodeId,
    resources: Option<&ResourceRewriter<'_>>,
    context: DeclarationContext,
    names: Option<&BTreeMap<String, String>>,
    forced_colors: bool,
) -> Result<CssRuleDeclarations, CssEmissionDiagnostic> {
    let group = matches!(context, DeclarationContext::Group);
    let valid = if group {
        named(tree, rule, "at-rule")
            && attribute(tree, rule, "name").is_some_and(|name| {
                name.eq_ignore_ascii_case("media")
                    || name.eq_ignore_ascii_case("supports")
                    || name.eq_ignore_ascii_case("starting-style")
                    || name.eq_ignore_ascii_case("container")
            })
    } else {
        named(tree, rule, "rule")
            && attribute(tree, rule, "kind")
                == Some(if matches!(context, DeclarationContext::Keyframe) {
                    "keyframe"
                } else {
                    "style"
                })
    };
    if !valid {
        return Err(invalid(tree, rule));
    }
    let admit_reset = forced_colors && super::forced_colors::has_reset_bundle(tree, rule);
    let mut result = CssRuleDeclarations::default();
    for &id in &tree.node(rule).unwrap().children {
        if named(tree, id, "selector-list")
            || (matches!(context, DeclarationContext::Keyframe)
                && named(tree, id, "keyframe-selector-list"))
            || named(tree, id, "comment")
            || (group
                && (named(tree, id, "group-media")
                    || named(tree, id, "group-supports")
                    || named(tree, id, "group-starting-style")
                    || named(tree, id, "group-container")))
        {
            continue;
        }
        if ["rule", "at-rule", "import"]
            .iter()
            .any(|name| named(tree, id, name))
        {
            result.deferred_children.push(id);
            continue;
        }
        if !named(tree, id, "declaration") {
            return Err(invalid(tree, id));
        }
        match attribute(tree, id, "important") {
            Some("true") if !admit_reset => {
                result.diagnostics.push(diagnostic(
                    tree,
                    id,
                    "cem.scoped_css.important_unsupported",
                    "managed CSS suppresses declarations marked !important",
                ));
                continue;
            }
            None | Some("false" | "true") => {}
            _ => return Err(invalid(tree, id)),
        }
        let name = attribute(tree, id, "name")
            .filter(|s| !s.is_empty())
            .ok_or_else(|| invalid(tree, id))?;
        let node = tree.node(id).unwrap();
        if node.children.is_empty() && attribute(tree, id, "value") != Some("") {
            return Err(invalid(tree, id));
        }
        if let Some(bad) = recovered_value(tree, id) {
            result.diagnostics.push(diagnostic(
                tree,
                bad,
                "cem.scoped_css.declaration_value_unsupported",
                "managed CSS suppresses a recovered declaration value",
            ));
            continue;
        }
        let animation_names = names.filter(|_| {
            [
                "animation-name",
                "-webkit-animation-name",
                "animation",
                "-webkit-animation",
            ]
            .iter()
            .any(|property| name.eq_ignore_ascii_case(property))
        });
        let value = if let Some(names) = animation_names {
            let emitted = super::emit_css_animation_names(tree, id, names)?;
            result.diagnostics.extend(emitted.diagnostics);
            let Some(value) = emitted.value else {
                continue;
            };
            value
        } else {
            match resources {
                None => components(tree, id).map_err(|_| invalid(tree, id))?,
                Some(resources) => {
                    match components_with(tree, id, |child, token| resources.token(child, token)) {
                        Ok(value) => value,
                        Err(error)
                            if matches!(
                                error.code,
                                "cem.scoped_css.resource_resolution_failed"
                                    | "cem.scoped_css.resource_grammar_unsupported"
                            ) =>
                        {
                            result.diagnostics.push(error);
                            continue;
                        }
                        Err(error) => return Err(error),
                    }
                }
            }
        };
        if value.is_empty() && attribute(tree, id, "custom-property") != Some("true") {
            result.diagnostics.push(diagnostic(
                tree,
                id,
                "cem.scoped_css.declaration_value_unsupported",
                "empty ordinary declaration value",
            ));
            continue;
        }
        let importance = if attribute(tree, id, "important") == Some("true") { " !important" } else { "" };
        result.declarations.push(CssEmittedDeclaration {
            node_id: id,
            text: format!("{}:{value}{importance};", ident(name)),
            source: node.source.clone(),
            range: node.range,
        });
    }
    Ok(result)
}

fn recovered_value(tree: &RetainedCemTree, id: AstNodeId) -> Option<AstNodeId> {
    if named(tree, id, "component-value") && attribute(tree, id, "kind") == Some("unknown") {
        return Some(id);
    }
    tree.node(id)?
        .children
        .iter()
        .find_map(|child| recovered_value(tree, *child))
}
fn invalid(tree: &RetainedCemTree, id: AstNodeId) -> CssEmissionDiagnostic {
    diagnostic(
        tree,
        id,
        "cem.scoped_css.declaration_tree_invalid",
        "missing or inconsistent retained declaration structure",
    )
}
