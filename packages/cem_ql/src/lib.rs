//! CEM-QL compiler and evaluator crate.
//!
//! This crate owns the query-language layers described in
//! `docs/cem-ql-stack-design-impl.md` §3. The initial surface fixes the
//! public module and type names so downstream work can build against a
//! stable contract while layer implementations land incrementally.

pub const VERSION: &str = env!("CARGO_PKG_VERSION");

pub mod api;
pub mod artifact;
pub mod attribute_activation;
pub mod attribute_datatypes;
pub mod attribute_readiness;
pub mod attribute_validation;
#[cfg(any(not(target_arch = "wasm32"), feature = "query-source-runtime"))]
pub mod structural_receiver;
#[cfg(any(not(target_arch = "wasm32"), feature = "application-source-runtime"))]
pub mod datatype_source_capsule;
#[cfg(any(not(target_arch = "wasm32"), feature = "application-source-runtime"))]
pub mod datatype_dependency_capsule;
#[cfg(any(not(target_arch = "wasm32"), feature = "application-source-runtime"))]
pub mod datatype_module_capsule;
#[cfg(any(not(target_arch = "wasm32"), feature = "query-source-runtime"))]
pub mod native_registrations;
#[cfg(any(not(target_arch = "wasm32"), feature = "query-source-runtime"))]
pub mod query_validator_capsule;
#[cfg(any(not(target_arch = "wasm32"), feature = "query-source-runtime"))]
pub mod query_source_endpoint;
#[cfg(any(not(target_arch = "wasm32"), feature = "query-source-runtime"))]
pub mod rule_source_transport;
#[cfg(any(not(target_arch = "wasm32"), feature = "query-source-runtime"))]
pub mod rule_source_endpoint;
#[cfg(feature = "debug-control")]
pub mod debug_control;
pub mod diagnostics;
pub mod declaration_artifact;
pub mod retained_payload_contract;
#[cfg(any(not(target_arch = "wasm32"), feature = "application-source-runtime"))]
pub mod declaration_closure;
#[cfg(any(not(target_arch = "wasm32"), feature = "application-source-runtime"))]
pub mod application_requirements;
#[cfg(all(feature = "application-contract-build", not(target_arch = "wasm32")))]
pub mod application_build;
#[cfg(any(not(target_arch = "wasm32"), feature = "application-source-runtime"))]
pub mod application_envelope;
#[cfg(any(not(target_arch = "wasm32"), feature = "application-source-runtime"))]
pub mod application_source_transport;
#[cfg(any(not(target_arch = "wasm32"), feature = "application-source-runtime"))]
pub mod application_source_endpoint;
#[cfg(any(
    not(target_arch = "wasm32"),
    feature = "component-runtime",
    feature = "query-source-runtime"
))]
pub mod selected_registry;
#[cfg(any(not(target_arch = "wasm32"), feature = "component-runtime", feature = "application-source-runtime"))]
pub mod application_declaration;
#[cfg(any(feature = "component-runtime", feature = "application-source-runtime"))]
pub mod application_runtime;
pub mod datatype_compilation;
pub mod datatype_availability;
pub mod function_activation;
pub mod datatype_conversion;
pub mod datatype_preparation;
pub mod datatype_facets;
pub mod datatype_enumeration;
pub mod datatype_names;
pub mod datatype_overrides;
pub mod datatype_results;
pub mod datatype_serialization;
pub mod preparation_evidence;
pub mod external_typed;
pub mod datatype_shipped;
mod typed_scalar;
pub mod datatype_validation;
pub mod embedded;
pub mod eval;
pub mod ir;
pub mod lexer;
pub mod native;
pub mod namespace_names;
pub mod parser;
pub mod render;
pub mod ssr_preparation;
pub mod ssr_island;
mod ssr_application_network;
mod ssr_modules;
mod ssr_css;
mod ssr_demo;
pub mod ssr_render;
pub mod ssr_stylesheets;
pub mod ssr_page;
pub mod ssr_browser_resources;
pub use instance_island::resume as ssr_browser_resume;
pub mod instance_island;
pub mod retained_template;
pub mod resolve;
pub mod semantic;
pub mod schema_references;
pub mod validation_structure;
pub mod attribute_values;
pub mod stdlib;
pub mod suggestions;
pub mod template;
pub mod template_artifact;
pub mod template_cache;
pub mod render_cache;
pub mod transport;
pub mod types;
pub mod xpath;
pub mod xslt;

#[cfg(test)]
mod compile_profile;

#[cfg(test)]
mod tests {
    use super::*;

    fn _accept<T>() {}

    #[test]
    fn version_matches_cargo() {
        assert_eq!(VERSION, env!("CARGO_PKG_VERSION"));
    }

    #[test]
    fn layered_runtime_contract_types_are_importable() {
        use crate::api::{
            compile, compile_expression, evaluate, evaluate_expression, load, parse,
            CompileContext, CompileError, CompiledExpression, EvaluationContext, ExpressionError,
            ExpressionEvaluation, LoadContext, LoadError, ParseResult, StandaloneExpressionBinding,
            StandaloneExpressionContext, CEM_QL_EXPRESSION_CONTENT_TYPE,
            CEM_QL_EXPRESSION_SCHEMA_URI,
        };
        use crate::artifact::{
            ArtifactLoadError, CompiledArtifact, CompiledArtifactIdentity, QueryArtifactFormat,
        };
        use crate::diagnostics::{DiagnosticCode, DiagnosticSpec, QueryDiagnostic};
        use crate::embedded::{
            EmbeddedArtifactRole, EmbeddedExpression, EmbeddedExpressionEvaluationPhase,
            EmbeddedExpressionProvenance, EmbeddedExpressionSlot, EmbeddedFunctionalFixture,
            EmbeddedFunctionalValidationReport, EmbeddedFunctionalWaiver,
            EmbeddedFunctionalWaiverScope, EmbeddedHostKind, EmbeddedHostProvenance,
            SchemaPackageIdentity,
        };
        use crate::eval::{
            AtomValue, BudgetAxis, EvalError, Evaluator, Item, ItemStream, QueryContextScope,
        };
        use crate::ir::lower::{IrLowerer, LowerResult};
        use crate::ir::{CompiledQuery, IrId, IrNode, IrRecordKey, IrStep, IrTree};
        use crate::lexer::{Lexer, Token, TokenKind};
        use crate::parser::{
            Axis, BinaryOp, Expression, FunctionDecl, FunctionParam, ImportDecl, LiteralValue,
            ModuleDecl, NameTest, ParseError, Parser, PathStep, PipelineStep, QName,
            QuantifierKind, RecordEntry, RecordKey, SetOp, SurfaceModule, SurfaceNode, TypeExpr,
            UnaryOp, VariableDecl,
        };
        use crate::resolve::{
            Arity, BindingEntry, BindingId, BindingKind, BindingSet, BindingTable, FunctionKey,
            ImportKind, ImportPolicy, ImportResolution, ModuleUri, NameResolver,
            OverlayFingerprint, OverlayKey, OverlayMap, QNameKey, Resolution, ResolutionReport,
            ResolutionTraceEvent, SchemaTypeId, StateSlotId, StdlibOverlay, TemplateRefId,
        };
        use crate::semantic::validate_module_shape;
        use crate::stdlib::{ModuleRegistry, StdlibFunction, StdlibImplKind, Tier};
        use crate::types::{
            AtomType, ContentType, FunctionSignature, FunctionSignatureKey, NodeKind, RecordField,
            SchemaTypeInfo, SchemaTypeRegistry, SubtypeChecker, TyConfig, Type, TypeChecker,
            TypeLattice, TypeReport,
        };

        _accept::<CompileContext>();
        _accept::<CompileError>();
        _accept::<CompiledExpression>();
        _accept::<EvaluationContext>();
        _accept::<ExpressionEvaluation>();
        _accept::<ExpressionError>();
        _accept::<LoadContext>();
        _accept::<LoadError>();
        _accept::<ParseResult>();
        _accept::<StandaloneExpressionBinding>();
        _accept::<StandaloneExpressionContext>();
        _accept::<CompiledArtifact>();
        _accept::<CompiledArtifactIdentity>();
        _accept::<ArtifactLoadError>();
        _accept::<QueryArtifactFormat>();
        _accept::<DiagnosticCode>();
        _accept::<DiagnosticSpec>();
        _accept::<QueryDiagnostic>();
        _accept::<EmbeddedExpression>();
        _accept::<EmbeddedExpressionSlot>();
        _accept::<EmbeddedExpressionEvaluationPhase>();
        _accept::<EmbeddedExpressionProvenance>();
        _accept::<EmbeddedHostProvenance>();
        _accept::<SchemaPackageIdentity>();
        _accept::<EmbeddedArtifactRole>();
        _accept::<EmbeddedHostKind>();
        _accept::<EmbeddedFunctionalFixture>();
        _accept::<EmbeddedFunctionalValidationReport>();
        _accept::<EmbeddedFunctionalWaiver>();
        _accept::<EmbeddedFunctionalWaiverScope>();
        _accept::<Evaluator>();
        _accept::<Item>();
        _accept::<AtomValue>();
        _accept::<ItemStream>();
        _accept::<BudgetAxis>();
        _accept::<EvalError>();
        _accept::<QueryContextScope>();
        _accept::<CompiledQuery>();
        _accept::<IrId>();
        _accept::<IrNode>();
        _accept::<IrRecordKey>();
        _accept::<IrTree>();
        _accept::<IrStep>();
        _accept::<IrLowerer>();
        _accept::<LowerResult>();
        _accept::<Lexer<'static>>();
        _accept::<Token>();
        _accept::<TokenKind>();
        _accept::<ParseError>();
        _accept::<Parser<'static>>();
        _accept::<SurfaceModule>();
        _accept::<SurfaceNode>();
        _accept::<ModuleDecl>();
        _accept::<ImportDecl>();
        _accept::<VariableDecl>();
        _accept::<FunctionDecl>();
        _accept::<FunctionParam>();
        _accept::<Expression>();
        _accept::<RecordEntry>();
        _accept::<RecordKey>();
        _accept::<LiteralValue>();
        _accept::<PathStep>();
        _accept::<PipelineStep>();
        _accept::<SetOp>();
        _accept::<BinaryOp>();
        _accept::<UnaryOp>();
        _accept::<QuantifierKind>();
        _accept::<QName>();
        _accept::<NameTest>();
        _accept::<Axis>();
        _accept::<TypeExpr>();
        _accept::<BindingId>();
        _accept::<Arity>();
        _accept::<SchemaTypeId>();
        _accept::<TemplateRefId>();
        _accept::<StateSlotId>();
        _accept::<QNameKey>();
        _accept::<FunctionKey>();
        _accept::<BindingKind>();
        _accept::<BindingEntry>();
        _accept::<BindingTable>();
        _accept::<BindingSet>();
        _accept::<NameResolver>();
        _accept::<ResolutionTraceEvent>();
        _accept::<Resolution>();
        _accept::<ResolutionReport>();
        _accept::<ImportPolicy>();
        _accept::<ImportResolution>();
        _accept::<ImportKind>();
        _accept::<ModuleUri>();
        _accept::<OverlayFingerprint>();
        _accept::<OverlayKey>();
        _accept::<OverlayMap>();
        _accept::<StdlibOverlay>();
        _accept::<ModuleRegistry>();
        _accept::<StdlibFunction>();
        _accept::<StdlibImplKind>();
        _accept::<Tier>();
        _accept::<AtomType>();
        _accept::<NodeKind>();
        _accept::<RecordField>();
        _accept::<ContentType>();
        _accept::<SchemaTypeInfo>();
        _accept::<SchemaTypeRegistry>();
        _accept::<FunctionSignatureKey>();
        _accept::<FunctionSignature>();
        _accept::<TyConfig>();
        _accept::<TypeReport>();
        _accept::<TypeLattice<'static>>();
        _accept::<SubtypeChecker<'static>>();
        _accept::<Type>();
        _accept::<TypeChecker>();

        let _compile: fn(&str, &CompileContext) -> Result<CompiledQuery, CompileError> = compile;
        let _compile_expression: fn(
            &str,
            &StandaloneExpressionContext,
        ) -> Result<CompiledExpression, ExpressionError> = compile_expression;
        let _evaluate: fn(&CompiledQuery, &EvaluationContext) -> ItemStream = evaluate;
        let _evaluate_expression: fn(
            &str,
            &StandaloneExpressionContext,
        ) -> Result<ExpressionEvaluation, ExpressionError> = evaluate_expression;
        let _parse: fn(&str) -> ParseResult = parse;
        assert_eq!(
            CEM_QL_EXPRESSION_CONTENT_TYPE,
            "application/vnd.cem.query-expression+cem-ql"
        );
        assert_eq!(
            CEM_QL_EXPRESSION_SCHEMA_URI,
            "https://cem.dev/ns/query/cem-ql/1#expression"
        );
        let _validate_module_shape: fn(&SurfaceModule) -> Vec<cem_ml::diagnostics::Diagnostic> =
            validate_module_shape;
        let _load: fn(
            cem_ml::content_cache::ContentHash,
            &LoadContext,
        ) -> Result<CompiledQuery, LoadError> = load;
    }
}
