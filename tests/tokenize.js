const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Registry, parseRawGrammar } = require('vscode-textmate');
const { loadWASM, OnigScanner, OnigString } = require('vscode-oniguruma');

async function main() {
  const wasm = fs.readFileSync(require.resolve('vscode-oniguruma/release/onig.wasm'));
  await loadWASM(wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength));

  const grammarPath = path.join(__dirname, '..', 'syntaxes', 'qvto.tmLanguage.json');
  const registry = new Registry({
    onigLib: Promise.resolve({ createOnigScanner: sources => new OnigScanner(sources), createOnigString: source => new OnigString(source) }),
    loadGrammar: async scope => scope === 'source.qvto'
      ? parseRawGrammar(fs.readFileSync(grammarPath, 'utf8'), grammarPath)
      : null
  });
  const grammar = await registry.loadGrammar('source.qvto');
  assert.ok(grammar);

  function scopeOf(line, word) {
    const offset = line.indexOf(word);
    assert.notEqual(offset, -1);
    const token = grammar.tokenizeLine(line).tokens.find(t => t.startIndex <= offset && t.endIndex > offset);
    return token.scopes;
  }

  assert.ok(scopeOf('transformation Demo(in model : ECORE);', 'transformation').includes('storage.type.qvto'));
  assert.ok(scopeOf('transformation Demo(in model : ECORE);', 'Demo').includes('entity.name.type.qvto'));
  assert.ok(scopeOf('mapping EPackage::toPackage() : EPackage {}', 'toPackage').includes('entity.name.function.qvto'));
  assert.ok(scopeOf('mapping notation::Diagram::diagramToDiagram() : usecase::UseCaseDiagram', 'diagramToDiagram').includes('entity.name.function.qvto'), 'a qualified mapping name should have function scope');
  assert.ok(scopeOf('var count := 2.5;', '2.5').includes('constant.numeric.qvto'));
  assert.ok(scopeOf('assert fatal (result.name <> null);', 'null').includes('constant.language.qvto'));
  assert.ok(scopeOf('// mapping is a comment', 'mapping').includes('comment.line.double-slash.qvto'));
  assert.ok(scopeOf('var count := 2; -- Check the count', 'Check').includes('comment.line.double-dash.qvto'), 'an inline -- comment should have comment scope');
  assert.ok(scopeOf('var count := 2 - 1;', '-').includes('keyword.operator.qvto'), 'a single dash should remain an operator');
  assert.ok(scopeOf("name := 'mapping';", 'mapping').includes('string.quoted.single.qvto'));
  assert.ok(scopeOf("name := '-- mapping';", 'mapping').includes('string.quoted.single.qvto'), 'dashes inside strings should remain string content');

  const cases = [
    ['mapping uml :: Class :: résumé$copy() : Integer', 'résumé$copy', 'entity.name.function'],
    ["var name := _'if';", 'if', 'variable.other.quoted'],
    ['var name := "-- mapping";', 'mapping', 'string.quoted.double'],
    [String.raw`var char := '\123';`, String.raw`\123`, 'constant.character.escape'],
    [String.raw`var char := '\q';`, String.raw`\q`, 'invalid.illegal.escape'],
    [String.raw`var text := '\'mapping';`, 'mapping', 'string.quoted.single'],
    ['var scale := 1.25e-3;', '1.25e-3', 'constant.numeric'],
    ['Sequence{1..3}', '..', 'keyword.operator'],
    ['a != b', '!=', 'keyword.operator'],
    ['a ::= b', '::=', 'keyword.operator'],
    ['<<Profile::Stereotype>>', '<<', 'punctuation.separator'],
    ['assert fatal (true);', 'fatal', 'keyword.control.assert-severity'],
    ['if a and not b then c endif', 'and', 'keyword.operator'],
    ['var found := self->invresolveoneIn(toElement);', 'invresolveoneIn', 'keyword.control'],
    ['var items : OrderedSet(Integer);', 'OrderedSet', 'support.type'],
    ['blackbox query external();', 'blackbox', 'storage.modifier']
  ];
  for (const [line, word, expected] of cases) {
    assert.ok(scopeOf(line, word).includes(`${expected}.qvto`), `${JSON.stringify(word)} in ${line} should have ${expected} scope`);
  }

  for (const [line, word] of [
    ['var error := 0;', 'error'],
    ['var catch := 0;', 'catch'],
    ['var UpperCaseName := 0;', 'UpperCaseName'],
    ['var if$branch := 0;', 'if$branch'],
    ['var value := 0xFF;', '0xFF']
  ]) {
    assert.deepEqual(scopeOf(line, word), ['source.qvto'], `${word} should have no special scope`);
  }
  assert.ok(!scopeOf("var text := 'a''b';", "''").includes('constant.character.escape.qvto'));

  const comment = grammar.tokenizeLine('/* begin comment');
  const afterComment = grammar.tokenizeLine('assert */ var count := 1;', comment.ruleStack).tokens;
  assert.ok(afterComment[0].scopes.includes('comment.block.qvto'));
  assert.ok(afterComment.some(token => token.scopes.includes('storage.type.qvto')), 'highlighting should resume after the block comment');

  console.log('QVTo TextMate tokenization checks passed');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
