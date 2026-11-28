const response = await fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" });
if (!response.ok) { location.replace("/login.html"); }
else {
  const data = await response.json();
  const bar = document.createElement("div");
  bar.style.cssText = "position:fixed;right:12px;top:12px;z-index:100000;display:flex;align-items:center;gap:8px;padding:7px 9px 7px 12px;border:1px solid #e8b8c3;border-radius:999px;background:rgba(255,248,249,.96);box-shadow:0 4px 18px #590d2220;color:#590d22;font:600 12px system-ui,sans-serif";
  const name = document.createElement("span"); name.textContent = data.user?.name || "Conta autorizada";
  const button = document.createElement("button"); button.type = "button"; button.textContent = "Sair";
  button.style.cssText = "border:0;border-radius:999px;padding:7px 11px;background:#800020;color:#fff;font:inherit;cursor:pointer";
  button.addEventListener("click", async () => { button.disabled = true; try { await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }); } finally { location.replace("/login.html"); } });
  bar.append(name, button); document.body.append(bar);
}