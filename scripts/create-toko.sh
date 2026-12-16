#!/usr/bin/env bash
# Buat toko + pemilik lewat edge function admin-create-toko.
# Password dibaca interaktif (tidak tampil, tidak disimpan). Butuh: curl, jq.
set -euo pipefail
URL="https://uthjketzveldahkrhpjp.supabase.co"
ANON="sb_publishable_udSHEbxpOMnefJf6K5nIaw_JdQhPQGI" # kunci publik, aman ada di repo

read -rp "Email admin: " ADMIN_EMAIL
read -rsp "Password admin: " ADMIN_PW; echo
read -rp "Nama toko [Warung Nazilla]: " TOKO; TOKO=${TOKO:-Warung Nazilla}
read -rp "Zona waktu [Asia/Makassar]: " TZ_; TZ_=${TZ_:-Asia/Makassar}
read -rp "Nama pemilik: " OWNER
read -rp "Email login pemilik: " OWNER_EMAIL
read -rsp "Password awal pemilik (min 8): " OWNER_PW; echo
read -rsp "PIN pemilik (4-6 angka): " PIN; echo

TOKEN=$(jq -n --arg e "$ADMIN_EMAIL" --arg p "$ADMIN_PW" '{email:$e,password:$p}' |
  curl -sf "$URL/auth/v1/token?grant_type=password" -H "apikey: $ANON" -H "Content-Type: application/json" -d @- |
  jq -r .access_token) || { echo "Login admin gagal"; exit 1; }

jq -n --arg t "$TOKO" --arg tz "$TZ_" --arg n "$OWNER" --arg l "$OWNER_EMAIL" --arg p "$OWNER_PW" --arg pin "$PIN" \
  '{toko:{nama:$t,timezone:$tz},pemilik:{nama:$n,login:$l,password_awal:$p,pin:$pin},plan:"gratis"}' |
  curl -s "$URL/functions/v1/admin-create-toko" -H "apikey: $ANON" -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" -d @- | jq .
