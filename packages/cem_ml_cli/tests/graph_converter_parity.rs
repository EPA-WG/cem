use serde_json::Value;
use std::{
    fs,
    path::PathBuf,
    process::{Command, Output},
    time::{SystemTime, UNIX_EPOCH},
};

struct Fixture(PathBuf);

impl Fixture {
    fn new() -> Self {
        let root = std::env::temp_dir().join(format!(
            "cem-graph-converter-parity-{}-{}",
            std::process::id(),
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        fs::create_dir(&root).unwrap();
        Self(root)
    }

    fn write(&self, name: &str, contents: &str) {
        fs::write(self.0.join(name), contents).unwrap();
    }

    fn read(&self, name: &str) -> Vec<u8> {
        fs::read(self.0.join(name)).unwrap()
    }

    fn run(&self, args: &[&str]) -> Output {
        Command::new(env!("CARGO_BIN_EXE_cem-ml"))
            .current_dir(&self.0)
            .args(args)
            .arg("--no-color")
            .output()
            .unwrap()
    }

    fn run_graph(&self) -> Output {
        self.run(&["transform", "--config", "graph.cem"])
    }
}

impl Drop for Fixture {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

fn assert_success(output: Output) {
    assert!(
        output.status.success() && output.stderr.is_empty(),
        "stdout: {}\nstderr: {}",
        String::from_utf8_lossy(&output.stdout),
        String::from_utf8_lossy(&output.stderr)
    );
}

fn assert_refusal(output: Output, code: &str) {
    let stderr = String::from_utf8_lossy(&output.stderr);
    assert!(
        !output.status.success() && stderr.contains(code),
        "{stderr}"
    );
}

#[test]
fn yaml_graph_uses_the_standalone_generic_cem_writer() {
    let fixture = Fixture::new();
    fixture.write(
        "source.yaml",
        "service:\n  name: 'Café {$literal()}'\n  enabled: true\n  ports: [80, 443]\n",
    );
    fixture.write(
        "graph.cem",
        r#"@doc cem-ml 1
{run |
    {import @id=source @src="source.yaml" @content-type=application/yaml @schema=https://cem.dev/ns/data/yaml/1 |
        {convert @id=generic @schema=https://cem.dev/ns/cem-ml/1 |
            {export @id=result @out="graph-output.cem"}
        }
    }
}
"#,
    );

    assert_success(fixture.run(&[
        "convert",
        "source.yaml",
        "--to-format",
        "cem",
        "--out",
        "standalone.cem",
    ]));
    assert_success(fixture.run_graph());
    let expected = fixture.read("standalone.cem");
    assert_eq!(fixture.read("graph-output.cem"), expected);
    let content = std::str::from_utf8(&expected).unwrap();
    for token in [
        "cem:generic-data",
        "Café",
        "data:boolean",
        "data:array",
        "443",
    ] {
        assert!(content.contains(token), "{content}");
    }

    fixture.write("source.yaml", "items: [\n");
    assert_refusal(fixture.run_graph(), "cem.yaml.parse_error");
    assert_eq!(fixture.read("graph-output.cem"), expected);
}

#[test]
fn xml_graph_exports_the_shared_literal_dom_as_binary_and_json() {
    let fixture = Fixture::new();
    fixture.write(
        "source.xml",
        r#"<catalog xmlns:p="urn:product" xmlns:cem="https://cem.dev/ns/cem-ml/1"><!--keep--><?go now?><p:item p:id="a">A &amp; B<![CDATA[<literal>]]></p:item><cem:expr>#source</cem:expr></catalog>"#,
    );
    fixture.write(
        "graph.cem",
        r#"@doc cem-ml 1
{run |
    {import @id=source @src="source.xml" @content-type=application/xml @schema=https://cem.dev/ns/data/xml/1 |
        {convert @id=dom @schema=https://cem.dev/ns/projection/dom/1 @converter=xml-to-cem-dom-projection-rust |
            {export @id=binary @out="graph-output.cem-bin"}
            {export @id=debug @out="graph-output.json" @content-type=application/vnd.cem.dom+json @schema=https://cem.dev/ns/projection/dom/1}
        }
    }
}
"#,
    );
    assert_success(fixture.run(&[
        "convert",
        "source.xml",
        "--to-format",
        "dom-bin",
        "--out",
        "standalone.cem-bin",
    ]));
    assert_success(fixture.run(&[
        "convert",
        "source.xml",
        "--to-format",
        "dom-json",
        "--out",
        "standalone.json",
    ]));
    assert_success(fixture.run_graph());

    let binary = fixture.read("standalone.cem-bin");
    assert!(!binary.is_empty());
    assert_eq!(fixture.read("graph-output.cem-bin"), binary);
    let json_bytes = fixture.read("graph-output.json");
    let dom: Value = serde_json::from_slice(&json_bytes).unwrap();
    assert_eq!(
        dom,
        serde_json::from_slice::<Value>(&fixture.read("standalone.json")).unwrap()
    );
    let children = dom["children"][0]["children"].as_array().unwrap();
    assert_eq!(children[0]["kind"], "comment");
    assert_eq!(children[0]["data"], "keep");
    assert_eq!(children[1]["kind"], "processing-instruction");
    assert_eq!(children[1]["target"], "go");
    assert_eq!(children[2]["namespace"], "urn:product");
    assert_eq!(children[2]["attributes"][0]["namespace"], "urn:product");
    assert_eq!(children[2]["attributes"][0]["value"], "a");
    assert_eq!(children[2]["children"][0]["data"], "A & B");
    assert_eq!(children[2]["children"][1]["kind"], "cdata");
    assert_eq!(children[2]["children"][1]["data"], "<literal>");
    assert_eq!(children[3]["kind"], "element");
    assert_eq!(children[3]["name"], "expr");
    assert_eq!(children[3]["children"][0]["data"], "#source");

    fixture.write("source.xml", "<catalog><p:item/></catalog>");
    assert_refusal(fixture.run_graph(), "cem.xml.unbound_namespace_prefix");
    assert_eq!(fixture.read("graph-output.cem-bin"), binary);
    assert_eq!(fixture.read("graph-output.json"), json_bytes);
}
