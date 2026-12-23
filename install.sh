#!/bin/bash
# تثبيت DZRT على بريمير (ماك). ينفع يتشغّل تاني في أي وقت: اللي موجود مش بينزل من جديد
main() {
  local BASE="${DZRT_BASE:-https://github.com/TheMoursi/dzrt-panel/releases/latest/download}"
  local EXT="$HOME/Library/Application Support/Adobe/CEP/extensions/DZRT" TOOLS="$HOME/Library/Application Support/DZRT"
  local MODEL="$TOOLS/models/ggml-large-v3-turbo-q5_0.bin" MODEL_SHA=394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2 BAD=0 T A v
  say() { printf '\n%s\n' "$1"; }
  fail() { echo "   ✗ $1"; BAD=1; }
  get() { curl -L --fail --retry 3 --connect-timeout 20 --progress-bar -o "$2" "$1"; }
  sha() { shasum -a 256 "$1" | cut -d' ' -f1; }
  field() { sed -n "s/.*\"$1\": *\"\([^\"]*\)\".*/\1/p" "$T/latest.json" | head -1; }
  [ "$(uname)" = Darwin ] || { echo "✗ السطر ده للماك بس."; exit 1; }
  [ "$(sw_vers -productVersion | cut -d. -f1)" -ge 13 ] || echo "⚠️ محتاج macOS 13 أو أحدث عشان مزامنة الترجمة وكشف الوش."
  T="$(mktemp -d)"; trap "rm -rf '$T'" EXIT

  say "١) البانل..."
  get "$BASE/latest.json" "$T/latest.json" && get "$BASE/DZRT-panel.zip" "$T/panel.zip" && get "$BASE/DZRT-mac-tools.zip" "$T/tools.zip" || { echo "✗ مقدرتش أنزّل. اتأكد من النت وشغّل السطر تاني."; exit 1; }
  { [ "$(sha "$T/panel.zip")" = "$(field sha256)" ] && [ "$(sha "$T/tools.zip")" = "$(field tools_sha256)" ]; } || { echo "✗ الملف نزل ناقص. شغّل السطر تاني."; exit 1; }
  unzip -q "$T/panel.zip" -d "$T/p" && unzip -q "$T/tools.zip" -d "$T/t" && [ -f "$T/p/DZRT/CSXS/manifest.xml" ] || { echo "✗ مقدرتش أفك الملف."; exit 1; }
  mkdir -p "$EXT" "$TOOLS/models" "$TOOLS/bin"
  if [ -f "$EXT/CSXS/manifest.xml" ]; then rsync -a --delete "$EXT/" "$TOOLS/previous/"; fi
  rsync -a --delete "$T/p/DZRT/" "$EXT/" || { echo "✗ مقدرتش أنسخ البانل"; exit 1; }
  cp "$T/t/whisper-cli" "$TOOLS/whisper-cli" && cp "$T/t/ajface" "$T/t/aasubject" "$TOOLS/bin/" || fail "مقدرتش أنسخ الأدوات"
  chmod +x "$TOOLS/whisper-cli" "$TOOLS/bin/ajface" "$TOOLS/bin/aasubject"
  echo "   ✓ النسخة $(field version)"

  say "٢) السماح لبريمير يفتح البانل..."
  for v in 9 10 11 12 13 14 15 16; do defaults write com.adobe.CSXS.$v PlayerDebugMode 1; done
  echo "   ✓"

  say "٣) yt-dlp (تنزيل الفيديوهات، حوالي 40 ميجا)..."
  if [ ! -x "$TOOLS/yt-dlp" ]; then
    get https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos "$TOOLS/yt-dlp.part" && mv "$TOOLS/yt-dlp.part" "$TOOLS/yt-dlp" && chmod +x "$TOOLS/yt-dlp"
  fi
  "$TOOLS/yt-dlp" --version >/dev/null 2>&1 && echo "   ✓" || fail "yt-dlp منزلش"

  say "٤) ffmpeg (الصوت والصورة، حوالي 30 ميجا)..."
  if [ ! -x "$TOOLS/ffmpeg" ]; then
    A=amd64; [ "$(sysctl -n hw.optional.arm64 2>/dev/null)" = 1 ] && A=arm64
    get "https://ffmpeg.martin-riedl.de/redirect/latest/macos/$A/release/ffmpeg.zip" "$T/f.zip" && unzip -o -q "$T/f.zip" ffmpeg -d "$T" && mv "$T/ffmpeg" "$TOOLS/ffmpeg" && chmod +x "$TOOLS/ffmpeg"
  fi
  "$TOOLS/ffmpeg" -version >/dev/null 2>&1 && echo "   ✓" || fail "ffmpeg منزلش"

  say "٥) موديل Whisper (مزامنة الترجمة، حوالي 550 ميجا، بياخد وقت)..."
  if [ ! -f "$MODEL" ] && get https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin "$MODEL.part"; then
    if [ "$(sha "$MODEL.part")" = "$MODEL_SHA" ]; then mv "$MODEL.part" "$MODEL"; else rm -f "$MODEL.part"; fi
  fi
  [ -f "$MODEL" ] && echo "   ✓" || fail "الموديل منزلش: البانل هيشتغل بس من غير مزامنة الترجمة"

  say "٦) مد الصورة بالـ AI (للعاجل والثامب، حوالي 300 ميجا)..."
  if [ ! -x "$TOOLS/uv" ]; then
    A=x86_64; [ "$(sysctl -n hw.optional.arm64 2>/dev/null)" = 1 ] && A=aarch64
    get "https://github.com/astral-sh/uv/releases/latest/download/uv-$A-apple-darwin.tar.gz" "$T/uv.tgz" && tar -xzf "$T/uv.tgz" -C "$T" && mv "$T/uv-$A-apple-darwin/uv" "$TOOLS/uv" && chmod +x "$TOOLS/uv"
  fi
  if ! "$TOOLS/venv/bin/python" -c 'import cv2, numpy, onnxruntime, PIL' >/dev/null 2>&1; then
    "$TOOLS/uv" venv -q --clear --python 3.12 "$TOOLS/venv" && "$TOOLS/uv" pip install -q --python "$TOOLS/venv/bin/python" onnxruntime opencv-python-headless numpy pillow
  fi
  if [ ! -f "$TOOLS/lama_fp32.onnx" ] && get https://huggingface.co/Carve/LaMa-ONNX/resolve/main/lama_fp32.onnx "$TOOLS/lama.part"; then
    if [ "$(sha "$TOOLS/lama.part")" = 1faef5301d78db7dda502fe59966957ec4b79dd64e16f03ed96913c7a4eb68d6 ]; then mv "$TOOLS/lama.part" "$TOOLS/lama_fp32.onnx"; else rm -f "$TOOLS/lama.part"; fi
  fi
  [ -f "$TOOLS/lama_fp32.onnx" ] && "$TOOLS/venv/bin/python" -c 'import cv2, numpy, onnxruntime, PIL' >/dev/null 2>&1 && echo "   ✓" || fail "مد الصورة بالـ AI منزلش: الصورة هتتمد بالبلر بداله"

  echo ""
  [ $BAD = 0 ] && echo "✓ خلصنا، كله تمام." || echo "⚠️ البانل اتثبت بس فيه حاجة ناقصة فوق. اتأكد من النت وشغّل السطر تاني."
  echo "اقفل بريمير خالص وافتحه تاني، وبعدين: Window ← Extensions ← DZRT - AJA"
  echo "أول مرة: من الترس فوق ← عام ← ملفاتك، اختار القوالب وفولدر التصدير."
  exit $BAD
}
main
