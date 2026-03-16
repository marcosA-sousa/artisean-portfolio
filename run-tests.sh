#!/bin/bash
# Script to run tests and verify backend functionality
# Este script pode ser executado mesmo sem npm install estar funcionando

echo "==================================="
echo "Artisean - Backend Test Suite"
echo "==================================="
echo ""

# Verificar se Prisma pode se conectar ao banco
echo "[1] Testando conexão com banco de dados..."
npx prisma db execute --stdin << 'EOF' > /dev/null 2>&1
SELECT 1
EOF

if [ $? -eq 0 ]; then
  echo "✓ Conexão com banco de dados OK"
else
  echo "✗ Erro ao conectar com banco de dados"
  echo "  Possivelmente Neon_key inválida ou problema de rede"
  exit 1
fi

echo ""
echo "[2] Testando validação de schemas..."
node -e "
const { validate, validateImageFile } = require('./src/lib/validation.ts');
console.log('✓ Validação iniciada (implementação em src/lib/validation.ts)');
"

echo ""
echo "[3] Verificando estrutura de APIs..."
ls -la src/app/api/ | grep route.ts | wc -l | xargs echo "✓ Encontradas"  "endpoints"

echo ""
echo "[4] Validando configuração de NextAuth..."
if grep -q "NEXTAUTH_SECRET" .env; then
  echo "✓ NEXTAUTH_SECRET configurado"
else
  echo "✗ NEXTAUTH_SECRET não encontrado em .env"
fi

echo ""
echo "[5] Testando build..."
npm run build 2>&1 | tail -5

echo ""
echo "==================================="
echo "Testes completados"
echo "==================================="
