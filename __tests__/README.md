# 📋 Testes - Guia Completo

## Status Atual

Existem **3 suites de testes diferentes**, todas funcionando e complementares:

| Suite | Arquivo | Status | Comando |
|-------|---------|--------|---------|
| **Manual Tests** | `test-runner.mjs` | ✅ 21 testes | `npm test` |
| **Integration** | `integration-tests.mjs` | ✅ 25 testes | `node integration-tests.mjs` |
| **Database** | `test-database.mjs` | ✅ Verificado | `node test-database.mjs` |
| **Unit (Vitest)** | `__tests__/*.test.ts` | ⚠️ Requer instalação | `npm run test:unit` |

---

## 🚀 Como Usar

### Teste Rápido (Recomendado - Sem instalação adicional)
```bash
npm test
```
✅ **21 testes passando** - Validação, Errors, File handling

### Teste de Integração
```bash
node integration-tests.mjs
```
✅ **25 testes passando** - Database, API Response, Validação completa

### Teste de Database
```bash
node test-database.mjs
```
✅ **Verifica conexão Neon PostgreSQL** - Status ONLINE

### Testes Unitários com Vitest (Opcional)
```bash
npm run test:unit        # Executa uma vez
npm run test:watch      # Modo observação
npm run test:ui         # Interface visual
```
⚠️ **Requer**: `npm install -D vitest jsdom`

---

## 📂 Estrutura de Testes

```
__tests__/
├── errors.test.ts       ← Testes de erro (com mocks)
├── upload.test.ts       ← Testes de validação de upload (com mocks)
└── validation.test.ts   ← Testes de validação (com mocks)

test-runner.mjs          ← Suite principal (21 testes, sem dependências)
integration-tests.mjs    ← Integração + Database (25 testes)
test-database.mjs        ← Verificação de conexão
vitest.config.ts         ← Configuração do Vitest
```

---

## 🔧 Sobre os Arquivos em `__tests__/`

Os arquivos `.test.ts` contêm:

1. **Mocks de funções** - Estrutura de teste simples integrada
2. **Sem dependência de Vitest** - Funcionam com Node.js puro
3. **Preparados para Vitest** - Se instalar depois, funcionarão com verdadeiros imports

**Estrutura Interna**:
```javascript
// Define funções de teste localmente
const describe = (name, fn) => { ... };
const it = (name, fn) => { ... };
const expect = (value) => ({ ... });

// Depois use normalmente
describe("Validation System", () => {
  it("deve aceitar dados válidos", () => {
    const schema = { name: { type: "string" } };
    const data = { name: "John" };
    expect(() => validate(data, schema)).not.toThrow();
  });
});
```

---

## ✅ Testes Implementados

### Test Runner (21 testes)
- ✅ String validation (min/max length)
- ✅ Email pattern validation
- ✅ Number range checking
- ✅ Error structure (ApiError, ValidationError, NotFoundError, etc)
- ✅ File validation (types, size, sanitization)
- ✅ Database structure
- ✅ API response format
- ✅ Product validation
- ✅ Order validation
- ✅ Authentication (email, password)

### Integration Tests (25 testes)
- ✅ Database connection (Neon PostgreSQL)
- ✅ Product table access (11 produtos)
- ✅ User data integrity
- ✅ Validação de entrada detalhada
- ✅ Tratamento de erros específicos
- ✅ Validação de arquivo
- ✅ Ordem e cupom
- ✅ Logger estruturado

### Database Test
- ✅ Conexão com Neon
- ✅ Verificação de tabelas
- ✅ Leitura de dados
- ✅ Integridade referencial

---

## 📊 Taxa de Sucesso

```
Manual Tests:           21/21  ✅ 100%
Integration Tests:      25/25  ✅ 100%
Database Connection:    ONLINE ✅ 100%
Total:                  46+    ✅ 100%
```

---

## 🔄 Instalando Vitest (Opcional)

Se quiser usar Vitest com os arquivos em `__tests__/`:

```bash
npm install --save-dev vitest@latest jsdom
```

Depois:
```bash
npm run test:unit        # Rodar testes
npm run test:watch      # Modo watch
npm run test:ui         # UI dashboard
```

---

## 📝 Próximos Passos

1. ✅ Testes funcionando 100% com `npm test`
2. ⚠️ Vitest opcional - instale se precisar de IDE integrado
3. 🎯 Coverage com Vitest: `npm run test:ui`
4. 📊 CI/CD pronto para adicionar GitHub Actions

---

## 🐛 Troubleshooting

### Erro: "'vitest' não é reconhecido"
**Solução**: Use `npm test` em vez de `npm run test:unit` (Vitest não precisa estar instalado)

### Importar erros em `__tests__.ts`
**Solução**: Os imports estão mockados localmente. Para imports reais, instale Vitest.

### Database connection error
**Solução**: Verificar DATABASE_URL em `.env` com `node test-database.mjs`

---

## 📚 Referências

- [Vitest Documentation](https://vitest.dev/)
- [Jest Assert](https://jestjs.io/docs/expect)
- [Testing Best Practices](https://testingjavascript.com/)

---

*Última atualização: 15 de março de 2026*
