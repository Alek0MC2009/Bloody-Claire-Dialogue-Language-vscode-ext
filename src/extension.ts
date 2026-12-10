import * as vscode from 'vscode';

interface ComandoInfo {
    label: string;
    kind: vscode.CompletionItemKind;
    detail: string;
    insertText: string | vscode.SnippetString;
    documentation: string;
}

const COMANDOS: ComandoInfo[] = [
    {
        label: '/EG',
        kind: vscode.CompletionItemKind.Keyword,
        detail: 'Modo / estilo EG',
        insertText: '/EG',
        documentation: 'Prefijo/comando de control `/EG` en líneas de diálogo.'
    },
    {
        label: '/df',
        kind: vscode.CompletionItemKind.Keyword,
        detail: 'Control de diálogo',
        insertText: '/df',
        documentation: 'Comando de control `/df`.'
    },
    {
        label: '/NY',
        kind: vscode.CompletionItemKind.Variable,
        detail: 'Variable / nombre NY',
        insertText: '/NY',
        documentation: 'Inserta el valor dinámico `/NY`.'
    },
    {
        label: '/NA',
        kind: vscode.CompletionItemKind.Variable,
        detail: 'Variable / nombre NA',
        insertText: '/NA',
        documentation: 'Inserta el valor dinámico `/NA`.'
    },
    {
        label: '/NX',
        kind: vscode.CompletionItemKind.Variable,
        detail: 'Variable / nombre NX',
        insertText: '/NX',
        documentation: 'Inserta el valor dinámico `/NX`.'
    },
    {
        label: '/NL',
        kind: vscode.CompletionItemKind.Keyword,
        detail: 'Salto de línea / control NL',
        insertText: '/NL',
        documentation: 'Comando de salto/control `/NL`.'
    },
    {
        label: '/shake',
        kind: vscode.CompletionItemKind.Snippet,
        detail: 'Efecto temblor',
        insertText: new vscode.SnippetString('/shake${1:texto}/end_sh'),
        documentation: 'Aplica efecto `shake` y cierra con `/end_sh`.'
    },
    {
        label: '/wave',
        kind: vscode.CompletionItemKind.Snippet,
        detail: 'Efecto onda',
        insertText: new vscode.SnippetString('/wave${1:texto}/end_wv'),
        documentation: 'Aplica efecto `wave` y cierra con `/end_wv`.'
    },
    {
        label: '/glitch',
        kind: vscode.CompletionItemKind.Snippet,
        detail: 'Efecto glitch',
        insertText: new vscode.SnippetString('/glitch${1:texto}/end_gl'),
        documentation: 'Aplica efecto `glitch` y cierra con `/end_gl`.'
    },
    {
        label: '/c1',
        kind: vscode.CompletionItemKind.Color,
        detail: 'Color / estilo c1',
        insertText: new vscode.SnippetString('/c1${1:texto}/c0'),
        documentation: 'Aplica color/estilo `/c1` y restaura con `/c0`.'
    },
    {
        label: '/c2',
        kind: vscode.CompletionItemKind.Color,
        detail: 'Color / estilo c2',
        insertText: new vscode.SnippetString('/c2${1:texto}/c0'),
        documentation: 'Aplica color/estilo `/c2` y restaura con `/c0`.'
    },
    {
        label: '/c3',
        kind: vscode.CompletionItemKind.Color,
        detail: 'Color / estilo c3',
        insertText: new vscode.SnippetString('/c3${1:texto}/c0'),
        documentation: 'Aplica color/estilo `/c3` y restaura con `/c0`.'
    },
    {
        label: '/c0',
        kind: vscode.CompletionItemKind.Color,
        detail: 'Reset de color',
        insertText: '/c0',
        documentation: 'Restablece el color/estilo por defecto (`/c0`).'
    },
    {
        label: '/C{}',
        kind: vscode.CompletionItemKind.Property,
        detail: 'Elección / parámetro C{}',
        insertText: new vscode.SnippetString('/C{${1:SÍ|NO}}'),
        documentation: 'Bloque de opciones o parámetro `/C{...}`.'
    },
    {
        label: '/sfx:',
        kind: vscode.CompletionItemKind.Property,
        detail: 'Sonido',
        insertText: new vscode.SnippetString('/sfx:${1:blip}'),
        documentation: 'Reproduce un efecto de sonido.'
    },
    {
        label: '/sprite:',
        kind: vscode.CompletionItemKind.Property,
        detail: 'Sprite de personaje',
        insertText: new vscode.SnippetString('/sprite:${1:neutral}'),
        documentation: 'Cambia el sprite del personaje.'
    },
    {
        label: '/speaker%',
        kind: vscode.CompletionItemKind.Variable,
        detail: 'Hablante',
        insertText: new vscode.SnippetString('/speaker%${1:Nombre}'),
        documentation: 'Define quién habla.'
    }
];

const SFX_LISTA = ['blip', 'click', 'error', 'step'];
const SPRITES_LISTA = ['neutral', 'happy', 'sad', 'angry'];

function obtenerClavesExistentes(document: vscode.TextDocument, currentLine: number): string[] {
    const keys = new Set<string>();
    for (let i = 0; i < document.lineCount; i++) {
        if (i === currentLine) {
            continue;
        }
        const text = document.lineAt(i).text.trim();
        if (!text || text.startsWith('//') || text.startsWith('key;')) {
            continue;
        }
        const semiIndex = text.indexOf(';');
        if (semiIndex > 0) {
            keys.add(text.slice(0, semiIndex).trim());
        }
    }
    return Array.from(keys);
}

function validarDocumento(document: vscode.TextDocument, collection: vscode.DiagnosticCollection) {
    if (document.languageId !== 'dialogo') {
        return;
    }

    const diagnostics: vscode.Diagnostic[] = [];
    const seenKeys = new Map<string, number>();

    for (let lineIndex = 0; lineIndex < document.lineCount; lineIndex++) {
        const line = document.lineAt(lineIndex);
        const trimmed = line.text.trim();

        if (!trimmed || trimmed.startsWith('//')) {
            continue;
        }

        // 1. Comprobar separador ';'
        const firstSemi = line.text.indexOf(';');
        if (firstSemi === -1) {
            const range = new vscode.Range(lineIndex, 0, lineIndex, line.text.length);
            diagnostics.push(
                new vscode.Diagnostic(
                    range,
                    'Falta el separador ";" para separar la key y las traducciones.',
                    vscode.DiagnosticSeverity.Warning
                )
            );
            continue;
        }

        // 2. Comprobar claves duplicadas (excepto cabecera 'key')
        const key = line.text.slice(0, firstSemi).trim();
        if (key && key !== 'key') {
            if (seenKeys.has(key)) {
                const range = new vscode.Range(lineIndex, 0, lineIndex, firstSemi);
                diagnostics.push(
                    new vscode.Diagnostic(
                        range,
                        `Clave duplicada "${key}" (ya apareció en la línea ${seenKeys.get(key)! + 1}).`,
                        vscode.DiagnosticSeverity.Warning
                    )
                );
            } else {
                seenKeys.set(key, lineIndex);
            }
        }

        // 3. Comprobar etiquetas abiertas sin cerrar en la misma línea
        const pares: Array<[string, string, string]> = [
            ['/wave', '/end_wv', 'wave'],
            ['/shake', '/end_sh', 'shake'],
            ['/glitch', '/end_gl', 'glitch']
        ];

        for (const [openTag, closeTag, label] of pares) {
            const openCount = line.text.split(openTag).length - 1;
            const closeCount = line.text.split(closeTag).length - 1;
            if (openCount > closeCount) {
                const idx = line.text.indexOf(openTag);
                const range = new vscode.Range(lineIndex, idx, lineIndex, idx + openTag.length);
                diagnostics.push(
                    new vscode.Diagnostic(
                        range,
                        `Falta cerrar "${openTag}" con "${closeTag}" en esta línea (${label}).`,
                        vscode.DiagnosticSeverity.Information
                    )
                );
            }
        }
    }

    collection.set(document.uri, diagnostics);
}

export function activate(context: vscode.ExtensionContext) {
    const diagnosticsCollection = vscode.languages.createDiagnosticCollection('dialogo');
    context.subscriptions.push(diagnosticsCollection);

    if (vscode.window.activeTextEditor) {
        validarDocumento(vscode.window.activeTextEditor.document, diagnosticsCollection);
    }

    context.subscriptions.push(
        vscode.workspace.onDidOpenTextDocument((doc) => validarDocumento(doc, diagnosticsCollection)),
        vscode.workspace.onDidChangeTextDocument((e) => validarDocumento(e.document, diagnosticsCollection)),
        vscode.workspace.onDidCloseTextDocument((doc) => diagnosticsCollection.delete(doc.uri))
    );

    // Autocompletado de comandos, valores y keys
    const completionProvider = vscode.languages.registerCompletionItemProvider(
        'dialogo',
        {
            provideCompletionItems(document: vscode.TextDocument, position: vscode.Position) {
                const linePrefix = document
                    .lineAt(position)
                    .text.slice(0, position.character);

                if (/\/sfx:[A-Za-z0-9_-]*$/.test(linePrefix)) {
                    return SFX_LISTA.map((sfx) => {
                        const item = new vscode.CompletionItem(sfx, vscode.CompletionItemKind.Value);
                        item.detail = 'SFX disponible';
                        return item;
                    });
                }

                if (/\/sprite:[A-Za-z0-9_-]*$/.test(linePrefix)) {
                    return SPRITES_LISTA.map((sprite) => {
                        const item = new vscode.CompletionItem(sprite, vscode.CompletionItemKind.Value);
                        item.detail = 'Sprite disponible';
                        return item;
                    });
                }

                if (/\/[A-Za-z0-9_%:{}-]*$/.test(linePrefix)) {
                    return COMANDOS.map((cmd) => {
                        const item = new vscode.CompletionItem(cmd.label, cmd.kind);
                        item.detail = cmd.detail;
                        item.insertText = cmd.insertText;
                        item.documentation = new vscode.MarkdownString(cmd.documentation);
                        return item;
                    });
                }

                // Autocompletar keys existentes al inicio de línea (sin ';')
                if (!linePrefix.includes(';') && /^[A-Za-z0-9_.-]*$/.test(linePrefix.trim())) {
                    const existingKeys = obtenerClavesExistentes(document, position.line);
                    return existingKeys.map((k) => {
                        const item = new vscode.CompletionItem(k, vscode.CompletionItemKind.Reference);
                        item.detail = 'Key existente en el archivo';
                        return item;
                    });
                }

                return undefined;
            }
        },
        '/',
        ':',
        '%',
        '.'
    );

    // Hover sobre comandos, pausas, escapes y \n
    const hoverProvider = vscode.languages.registerHoverProvider('dialogo', {
        provideHover(document, position) {
            const range = document.getWordRangeAtPosition(position, /\/[A-Za-z0-9_%:{}]+|\^\d+|&{1,2}|\\n/);
            if (!range) {
                return undefined;
            }

            const word = document.getText(range);

            if (word === '\\n') {
                return new vscode.Hover('**Salto de línea** dentro del texto de diálogo (`\\n`).');
            }

            if (/^\^\d+$/.test(word)) {
                return new vscode.Hover(`**Pausa**: espera \`${word.slice(1)}\` frames/ticks.`);
            }

            if (/^&{1,2}$/.test(word)) {
                return new vscode.Hover(`**Continuación / escape**: secuencia \`${word}\`.`);
            }

            const encontrado = COMANDOS.find((c) => word.startsWith(c.label));
            if (encontrado) {
                return new vscode.Hover(
                    new vscode.MarkdownString(`**${encontrado.label}** — *${encontrado.detail}*\n\n${encontrado.documentation}`)
                );
            }

            return undefined;
        }
    });

    context.subscriptions.push(completionProvider, hoverProvider);
}

export function deactivate() { }
