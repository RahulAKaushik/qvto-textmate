# QVTo TextMate grammar

This repository contains a TextMate grammar for Eclipse QVT Operational (`.qvto`) source files. Its root scope is `source.qvto`. It recognizes comments, quoted strings, numeric and language constants, QVTo declarations and control words, operators, and type names.

The grammar assigns TextMate scopes; the editor or GitHub theme chooses the displayed colors. This does not reproduce Eclipse's exact palette.

## Test

```sh
npm ci
npm test
```

The tests use the VS Code TextMate tokenizer to check QVTo scopes for comments, strings and escapes, quoted identifiers, numeric literals, declaration names, keywords, operators, and built-in types. The grammar follows the [QVT 1.3 Operational Mappings concrete syntax (§8.4)](https://www.omg.org/spec/QVT/1.3/PDF#page=181) and the [Eclipse QVTo lexer and parser](https://github.com/eclipse-qvto/org.eclipse.qvto/tree/8c01c4f6ff44e9e29fb667b2744724d39c4377dc/plugins/org.eclipse.m2m.qvt.oml.cst.parser/cst). Its patterns classify source text without validating whole programs or resolving user-defined types.

The grammar and tests are MIT licensed. QVTo files used as Linguist samples live separately in the Linguist contribution and retain their source repositories' EPL-1.0 attribution.

## Linguist integration

Linguist requires this grammar in a separately hosted public Git repository with an approved license. After publishing this repository, run `script/add-grammar https://github.com/OWNER/qvto-textmate` from a Linguist checkout. That script registers the grammar submodule and generates the integration files. See the companion `QVTO_LINGUIST_PR_GUIDE.md` in the parent workspace.
