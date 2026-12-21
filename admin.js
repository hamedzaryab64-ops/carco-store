
let adminAccessToken = null;

const adminButton = document.createElement("button");
adminButton.textContent = "ورود مدیر";
document.querySelector("header nav").appendChild(adminButton);

const loginBox = document.createElement("div");
loginBox.id = "adminLoginBox";
loginBox.style.cssText =
  "display:none;position:fixed;inset:0;background:#000c;z-index:9999;align-items:center;justify-content:center;padding:20px;";

loginBox.innerHTML = `
  <div style="background:#1c1c1c;border:1px solid #d6ad55;border-radius:14px;padding:25px;width:100%;max-width:380px">
    <h2 style="color:#d6ad55">ورود مدیر CARCO</h2>
    <form id="adminLoginForm">
      <input id="adminEmail" type="email" placeholder="ایمیل مدیر" required style="width:100%;padding:12px;margin:10px 0">
      <input id="adminPassword" type="password" placeholder="رمز عبور" required style="width:100%;padding:12px;margin:10px 0">
      <button type="submit" style="width:100%">ورود</button>
    </form>
    <p id="adminMessage" style="color:#d6ad55"></p>
    <button id="adminClose">بستن</button>
  </div>
`;

document.body.appendChild(loginBox);

adminButton.onclick = () => {
  loginBox.style.display = "flex";
};

document.getElementById("adminClose").onclick = () => {
  loginBox.style.display = "none";
};

document.getElementById("adminLoginForm").onsubmit =
async function(e) {
  e.preventDefault();

  const message = document.getElementById("adminMessage");
  message.textContent = "در حال بررسی...";

  try {
    const response = await fetch(
      SUPABASE_URL + "/auth/v1/token?grant_type=password",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_KEY
        },
        body: JSON.stringify({
          email: document.getElementById("adminEmail").value,
          password: document.getElementById("adminPassword").value
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error("ایمیل یا رمز عبور اشتباه است.");
    }

    const check = await fetch(
      SUPABASE_URL + "/rest/v1/rpc/is_admin",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_KEY,
          "Authorization": "Bearer " + data.access_token
        },
        body: "{}"
      }
    );

    if (!check.ok) {
      throw new Error("بررسی دسترسی مدیر ناموفق بود.");
    }

    if (await check.json() !== true) {
      throw new Error("این حساب مدیر نیست.");
    }

    adminAccessToken = data.access_token;
    message.textContent = "ورود مدیر موفق بود!";
    setTimeout(() => {
  loginBox.style.display = "none";
}, 1000);
    adminButton.textContent = "مدیر وارد شده";
    manageButton.style.display = "inline-block";
logoutButton.style.display = "inline-block";
    
  } catch (error) {
    message.textContent = error.message;
  }
};
const logoutButton = document.createElement("button");
logoutButton.textContent = "خروج مدیر";
logoutButton.style.display = "none";
document.querySelector("header nav").appendChild(logoutButton);

adminButton.addEventListener("click", () => {
  if (adminAccessToken) {
    logoutButton.style.display = "inline-block";
  }
});

logoutButton.onclick = () => {
  adminAccessToken = null;
  document.getElementById("adminPassword").value = "";
  document.getElementById("adminMessage").textContent = "";
  document.getElementById("adminLoginBox").style.display = "none";
  adminButton.textContent = "ورود مدیر";
  logoutButton.style.display = "none";
};
const manageButton = document.createElement("button");
manageButton.textContent = "مدیریت محصولات";
manageButton.style.display = "none";
document.querySelector("header nav").appendChild(manageButton);

const manageBox = document.createElement("div");
manageBox.style.cssText =
"display:none;background:#1c1c1c;padding:20px;margin:15px;border:1px solid #d6ad55;border-radius:12px;";

document.body.insertBefore(manageBox, document.querySelector("footer"));

const oldLogin = document.getElementById("adminLoginForm");

oldLogin.addEventListener("submit", () => {
  const timer = setInterval(() => {
    if (adminAccessToken) {
      manageButton.style.display = "inline-block";
      clearInterval(timer);
    }
  }, 300);
  setTimeout(() => clearInterval(timer), 30000);
});

logoutButton.addEventListener("click", () => {
  manageButton.style.display = "none";
  manageBox.style.display = "none";
});

manageButton.onclick = () => {
  if (!adminAccessToken) return;
  manageBox.style.display = "block";
  showAdminProducts();
  manageBox.scrollIntoView();
};

async function adminRequest(method, id, body) {
  if (!adminAccessToken) throw new Error("ابتدا وارد شوید");

  const url = SUPABASE_URL + "/rest/v1/products" +
    (id != null ? "?id=eq." + encodeURIComponent(id) : "");

  const response = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_KEY,
      Authorization: "Bearer " + adminAccessToken,
      Prefer: "return=representation"
    },
    body: body ? JSON.stringify(body) : undefined
  });

  if (!response.ok) throw new Error(await response.text());

  const result = await response.json();
  if (!result.length) throw new Error("عملیات انجام نشد");

  await loadProducts();
  renderProducts();
  showAdminProducts();
}

function showAdminProducts() {
  manageBox.innerHTML = "";

  const title = document.createElement("h2");
  title.textContent = "مدیریت محصولات CARCO";
  manageBox.appendChild(title);

  const add = document.createElement("button");
  add.textContent = "➕ افزودن محصول";
  add.onclick = () => editAdminProduct(null);
  manageBox.appendChild(add);

  products.forEach(p => {
    const row = document.createElement("div");
    row.style.cssText = "padding:15px;border-bottom:1px solid #555";

    const name = document.createElement("p");
    name.textContent = p.name + " - " + money(p.price) + " تومان";
    row.appendChild(name);

    const edit = document.createElement("button");
    edit.textContent = "✏️ ویرایش";
    edit.onclick = () => editAdminProduct(p);

    const del = document.createElement("button");
    del.textContent = "🗑 حذف";
    del.onclick = async () => {
      if (!confirm("محصول حذف شود؟")) return;
      try {
        await adminRequest("DELETE", p.id);
      } catch (e) {
        alert(e.message);
      }
    };

    row.append(edit, del);
    manageBox.appendChild(row);
  });

  const close = document.createElement("button");
  close.textContent = "بستن پنل";
  close.onclick = () => manageBox.style.display = "none";
  manageBox.appendChild(close);
}

function editAdminProduct(p) {
  const name = prompt("نام محصول:", p?.name || "");
  if (!name?.trim()) return;

  const vehicle = prompt("نام خودرو:", p?.car || "");
  if (vehicle === null) return;

  const category = prompt("دسته‌بندی:", p?.category || "");
  if (category === null) return;

  const raw = prompt("قیمت به تومان:", p?.price || 0);
  if (raw === null) return;

  const price = Number(raw);
  if (!raw.trim() || !Number.isFinite(price) || price < 0) {
    alert("قیمت معتبر وارد کنید");
    return;
  }

  adminRequest(p ? "PATCH" : "POST", p?.id ?? null, {
    name: name.trim(), vehicle, category, price
  }).catch(e => alert(e.message));
}
