#!/usr/bin/env sh
# V7: compila o motor Rust no Linux ou no Mac (o COMPILAR-RUST.bat/.ps1 é o do Windows).
#   sh COMPILAR-RUST.sh
# Roda "cargo build --release" dentro de rust/ e confere o programa em
# rust/target/release/mundomodelado-render (onde o render-rust procura, depois de MM_RENDER_RUST).
# NÃO instala nada: sem cargo, para e pede permissão para instalar o Rust.
# Linux sem placa de vídeo: o motor usa o adaptador de software do Vulkan (pacote mesa-vulkan-drivers,
# o "lavapipe"); peça permissão antes de instalar. MM_RUST_BACKEND=vulkan|gl|metal força um backend.
# Saída: 0 = compilou; 1 = a compilação falhou; 2 = cargo ausente.
set -u
cd "$(dirname "$0")/rust" || exit 1
if ! command -v cargo >/dev/null 2>&1; then
  echo "cargo não encontrado. Para usar o motor Rust, instale o Rust (https://rustup.rs) — peça permissão antes."
  exit 2
fi
echo "Compilando o motor Rust (a primeira vez baixa as dependências e demora)..."
if ! cargo build --release; then
  echo "A compilação falhou. Veja as mensagens acima."
  exit 1
fi
alvo="${CARGO_TARGET_DIR:-target}/release/mundomodelado-render"
case "$alvo" in /*) exe="$alvo" ;; *) exe="./$alvo" ;; esac
if [ ! -x "$exe" ]; then
  echo "O cargo terminou, mas o programa não apareceu em rust/$alvo."
  exit 1
fi
echo "Pronto: $exe (dentro de rust/)"
"$exe" | head -1
exit 0
