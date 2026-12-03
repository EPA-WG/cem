//! Query access to shared constructed CEM values. A reference occurrence has
//! an output parent; its explicit targets retain their original source parents.
use super::*;
use crate::render::{RenderPlanAttribute, RenderPlanNode};

#[derive(Debug, Clone)]
pub struct OutputView {
    owner: Arc<Vec<RenderPlanNode>>,
    xpath: super::xpath_values::ProjectionCache,
    path: Vec<usize>,
    attribute: Option<usize>,
    // Explicit native derivation anchor; ordinary output has no source grant.
    source: Option<Arc<super::RetainedCemNode>>,
}

pub fn output_nodes(nodes: Vec<RenderPlanNode>) -> ItemStream {
    shared_output_nodes(Arc::new(nodes))
}

pub fn shared_output_nodes(owner: Arc<Vec<RenderPlanNode>>) -> ItemStream {
    output_nodes_with_owner(owner, None)
}

/// Constructed nodes retain their original native derivation owner. This is
/// provenance, not a source reparse or permission/adoption grant. Generated nodes
/// do not claim physical author line numbers. Reference targets stay untouched.
pub fn output_nodes_with_source(nodes: Vec<RenderPlanNode>, source: super::RetainedCemNode) -> ItemStream {
    output_nodes_with_owner(Arc::new(nodes), Some(Arc::new(source)))
}

fn output_nodes_with_owner(owner: Arc<Vec<RenderPlanNode>>, source: Option<Arc<super::RetainedCemNode>>) -> ItemStream {
    let xpath = Arc::new(std::sync::Mutex::new(None));
    ItemStream::from_items(
        (0..owner.len())
            .map(|index| {
                Item::native(OutputView {
                    owner: owner.clone(),
                    xpath: xpath.clone(),
                    path: vec![index],
                    attribute: None,
                    source: source.clone(),
                })
            })
            .collect(),
    )
}

pub fn output_attribute(attribute: RenderPlanAttribute) -> Item {
    let source_map = attribute.source_map.clone();
    Item::native(OutputView {
        owner: Arc::new(vec![RenderPlanNode::Element {
            tag: "value".into(),
            namespace: None,
            qualified_name: None,
            attributes: vec![attribute],
            children: Vec::new(),
            source_map,
        }]),
        xpath: Arc::new(std::sync::Mutex::new(None)),
        path: vec![0],
        attribute: Some(0),
        source: None,
    })
}

impl OutputView {
    pub(crate) fn derivation_source(&self) -> Option<&super::RetainedCemNode> {
        self.source.as_deref()
    }

    pub(crate) fn xpath_cache(&self) -> &super::xpath_values::ProjectionCache {
        &self.xpath
    }
    pub(crate) fn owner_values(&self) -> ItemStream {
        output_nodes_with_owner(self.owner.clone(), self.source.clone())
    }

    pub fn node(&self) -> &RenderPlanNode {
        let mut node = &self.owner[self.path[0]];
        for &index in &self.path[1..] {
            let RenderPlanNode::Element { children, .. } = node else {
                unreachable!("validated output path")
            };
            node = &children[index];
        }
        node
    }
    fn attribute(&self) -> Option<&RenderPlanAttribute> {
        let RenderPlanNode::Element { attributes, .. } = self.node() else {
            return None;
        };
        attributes.get(self.attribute?)
    }
    fn child(&self, index: usize) -> Item {
        let mut path = self.path.clone();
        path.push(index);
        Item::native(Self {
            owner: self.owner.clone(),
            xpath: self.xpath.clone(),
            path,
            attribute: None,
            source: self.source.clone(),
        })
    }
}

impl QueryItemView for OutputView {
    fn provenance(&self) -> Option<cem_ml::value::artifact::CemValueProvenance> {
        let source = self.source.as_ref()?.query_item();
        let mut provenance = source.view()?.provenance()?;
        provenance.line_number = None;
        Some(provenance)
    }
    fn as_any(&self) -> &dyn Any {
        self
    }
    fn representation_id(&self) -> &'static str {
        "cem.constructed-value"
    }
    fn identity(&self) -> String {
        format!(
            "cem:output:{:p}:{:?}:{:?}",
            Arc::as_ptr(&self.owner),
            self.path,
            self.attribute
        )
    }
    fn kind(&self) -> QueryItemViewKind {
        QueryItemViewKind::Node
    }
    fn parent(&self, _: QueryContextScope) -> Result<Option<Item>, QueryNodeAccessError> {
        let mut parent = self.clone();
        if parent.attribute.take().is_none() {
            parent.path.pop();
        }
        Ok((!parent.path.is_empty()).then(|| Item::native(parent)))
    }
    fn children(
        &self,
        _: QueryContextScope,
    ) -> Result<QueryNodeIterator<'_>, QueryNodeAccessError> {
        let count = match self.node() {
            RenderPlanNode::Element { children, .. } if self.attribute.is_none() => children.len(),
            _ => 0,
        };
        Ok(Box::new((0..count).map(|i| Ok(self.child(i)))))
    }
    fn attributes(
        &self,
        _: QueryContextScope,
    ) -> Result<QueryNodeIterator<'_>, QueryNodeAccessError> {
        let count = match self.node() {
            RenderPlanNode::Element { attributes, .. } if self.attribute.is_none() => {
                attributes.len()
            }
            _ => 0,
        };
        Ok(Box::new((0..count).map(|i| {
            Ok(Item::native(Self {
                attribute: Some(i),
                ..self.clone()
            }))
        })))
    }
    fn source_map(&self) -> Option<SourceMapStack> {
        if let Some(attribute) = self.attribute() {
            return Some(attribute.source_map.clone());
        }
        Some(match self.node() {
            RenderPlanNode::Element { source_map, .. }
            | RenderPlanNode::Reference { source_map, .. }
            | RenderPlanNode::Text { source_map, .. }
            | RenderPlanNode::Cdata { source_map, .. }
            | RenderPlanNode::Comment { source_map, .. }
            | RenderPlanNode::ProcessingInstruction { source_map, .. } => source_map.clone(),
        })
    }
    fn value_contract(&self) -> Option<cem_ml::schema::document_model::AttributeValueContract> {
        self.attribute()?.contract.as_deref().cloned()
    }
    fn field(&self, name: &str) -> Option<Vec<Item>> {
        let text = |s: &str| Some(vec![Item::Atomic(AtomValue::String(s.into()))]);
        if name == "id" {
            return text(&self.identity());
        }
        if let Some(attribute) = self.attribute() {
            return match name {
                "kind" => text("attribute"),
                "name" => text(&attribute.name),
                "namespace" => text(attribute.namespace.as_deref().unwrap_or("")),
                "value" => text(&attribute.value),
                "values" => Some(attribute.value_stream.items.clone()),
                "datatype" => attribute
                    .contract
                    .as_ref()
                    .and_then(|c| c.model.value_type.as_deref())
                    .and_then(text),
                _ => None,
            };
        }
        match (name, self.node()) {
            ("kind", node) => text(match node {
                RenderPlanNode::Element { .. } => "element",
                RenderPlanNode::Reference { .. } => "reference",
                RenderPlanNode::Text { .. } => "text",
                RenderPlanNode::Cdata { .. } => "cdata",
                RenderPlanNode::Comment { .. } => "comment",
                RenderPlanNode::ProcessingInstruction { .. } => "processing-instruction",
            }),
            ("name", RenderPlanNode::Element { tag, .. }) => text(tag),
            ("namespace", RenderPlanNode::Element { namespace, .. }) => {
                text(namespace.as_deref().unwrap_or(""))
            }
            ("nodes", RenderPlanNode::Element { tag, namespace, children, .. })
                if tag == "payload" && namespace.as_deref() == Some(crate::instance_island::PARTS[3].1) =>
            {
                let items = (0..children.len()).map(|index| self.child(index)).collect::<Vec<_>>();
                crate::instance_island::payload::serialized_nodes(&items)
            }
            ("children", RenderPlanNode::Element { children, .. }) => {
                Some((0..children.len()).map(|i| self.child(i)).collect())
            }
            ("attributes", RenderPlanNode::Element { attributes, .. }) => Some(
                (0..attributes.len())
                    .map(|i| {
                        Item::native(Self {
                            attribute: Some(i),
                            ..self.clone()
                        })
                    })
                    .collect(),
            ),
            ("name", RenderPlanNode::ProcessingInstruction { target, .. }) => text(target),
            ("value" | "data", RenderPlanNode::ProcessingInstruction { data, .. }) => text(data),
            ("occurrence", RenderPlanNode::Reference { .. }) => {
                Some(vec![Item::Atomic(AtomValue::Boolean(true))])
            }
            ("targets", RenderPlanNode::Reference { reference, .. }) => {
                Some(reference.values().to_vec())
            }
            ("targets_available", RenderPlanNode::Reference { .. }) => {
                Some(vec![Item::Atomic(AtomValue::Boolean(true))])
            }
            (
                "value",
                RenderPlanNode::Text { text: value, .. }
                | RenderPlanNode::Cdata { text: value, .. }
                | RenderPlanNode::Comment { text: value, .. },
            ) => text(value),
            _ => None,
        }
    }
    fn text_fragments(
        &self,
        scope: QueryContextScope,
    ) -> Result<QueryNodeTextIterator<'_>, QueryNodeAccessError> {
        if let Some(attribute) = self.attribute() {
            return Ok(borrowed_item_text(&attribute.value_stream.items, scope));
        }
        Ok(borrowed_node_text(self.node(), scope, true))
    }
    fn text_segments(
        &self,
        scope: QueryContextScope,
    ) -> Result<QueryTextSegments<'_>, QueryNodeAccessError> {
        if let Some(attribute) = self.attribute() {
            return Ok(item_text(&attribute.value_stream.items, scope));
        }
        Ok(node_text(self.node(), scope, true))
    }
}

fn item_text(items: &[Item], scope: QueryContextScope) -> QueryTextSegments<'_> {
    Box::new(
        items
            .iter()
            .flat_map(move |item| -> QueryTextSegments<'_> {
                if let Some(values) = values::reference_values(item) {
                    return item_text(values, scope);
                }
                if let Some(view) = item.view().filter(|v| v.kind() == QueryItemViewKind::Node) {
                    return view
                        .text_segments(scope)
                        .unwrap_or_else(|error| Box::new(std::iter::once(Err(error))));
                }
                match item {
                    Item::Atomic(
                        AtomValue::String(s) | AtomValue::Decimal(s) | AtomValue::AnyUri(s),
                    ) => Box::new(std::iter::once(Ok(std::borrow::Cow::Borrowed(s.as_str())))),
                    _ => Box::new(std::iter::once(item.atom()
                        .map(|atom| std::borrow::Cow::Owned(crate::render::item_to_string(&Item::Atomic(atom))))
                        .ok_or(QueryNodeAccessError::Unsupported))),
                }
            }),
    )
}

fn node_text(
    node: &RenderPlanNode,
    scope: QueryContextScope,
    root: bool,
) -> QueryTextSegments<'_> {
    match node {
        RenderPlanNode::Element { children, .. } => Box::new(
            std::iter::once(Ok(std::borrow::Cow::Borrowed(""))).chain(
                children
                    .iter()
                    .flat_map(move |child| node_text(child, scope, false)),
            ),
        ),
        RenderPlanNode::Reference { reference, .. } => item_text(reference.values(), scope),
        RenderPlanNode::Text { text, .. } | RenderPlanNode::Cdata { text, .. } => {
            Box::new(std::iter::once(Ok(std::borrow::Cow::Borrowed(text.as_str()))))
        }
        RenderPlanNode::Comment { text, .. } if root => {
            Box::new(std::iter::once(Ok(std::borrow::Cow::Borrowed(text.as_str()))))
        }
        RenderPlanNode::ProcessingInstruction { data, .. } if root => {
            Box::new(std::iter::once(Ok(std::borrow::Cow::Borrowed(data.as_str()))))
        }
        _ => Box::new(std::iter::once(Ok(std::borrow::Cow::Borrowed("")))),
    }
}

fn borrowed_item_text(items: &[Item], scope: QueryContextScope) -> QueryNodeTextIterator<'_> {
    Box::new(
        items
            .iter()
            .flat_map(move |item| -> QueryNodeTextIterator<'_> {
                if let Some(values) = values::reference_values(item) {
                    return borrowed_item_text(values, scope);
                }
                if let Some(view) = item.view() {
                    return view
                        .text_fragments(scope)
                        .unwrap_or_else(|error| Box::new(std::iter::once(Err(error))));
                }
                match item {
                    Item::Atomic(
                        AtomValue::String(s) | AtomValue::Decimal(s) | AtomValue::AnyUri(s),
                    ) => Box::new(std::iter::once(Ok(s.as_str()))),
                    _ => Box::new(std::iter::once(Err(QueryNodeAccessError::Unsupported))),
                }
            }),
    )
}

fn borrowed_node_text(
    node: &RenderPlanNode,
    scope: QueryContextScope,
    root: bool,
) -> QueryNodeTextIterator<'_> {
    match node {
        RenderPlanNode::Element { children, .. } => Box::new(
            std::iter::once(Ok("")).chain(
                children
                    .iter()
                    .flat_map(move |child| borrowed_node_text(child, scope, false)),
            ),
        ),
        RenderPlanNode::Reference { reference, .. } => borrowed_item_text(reference.values(), scope),
        RenderPlanNode::Text { text, .. } | RenderPlanNode::Cdata { text, .. } => {
            Box::new(std::iter::once(Ok(text.as_str())))
        }
        RenderPlanNode::Comment { text, .. } if root => {
            Box::new(std::iter::once(Ok(text.as_str())))
        }
        RenderPlanNode::ProcessingInstruction { data, .. } if root => {
            Box::new(std::iter::once(Ok(data.as_str())))
        }
        _ => Box::new(std::iter::once(Ok(""))),
    }
}
