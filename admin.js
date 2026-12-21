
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
