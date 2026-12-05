// The "Apps" login, the way the Tree Apps do it: WikiTree's login page sends the browser back with an authcode,
// which is exchanged for the login. Logged in, the API also returns private profiles that the person may see.
// Cookie names are the Tree Apps' own, so a login made in any Tree App also counts here.
const C_NAME = "WikiTreeAPI_userName";
const C_ID = "WikiTreeAPI_userId";

export function currentUser(api) {
    const name = api.cookie(C_NAME);
    return name ? { name, id: api.cookie(C_ID) } : null;
}

/** If the page was opened with ?authcode=..., finish the login and tidy the address. */
export async function finishLogin(api, location = window.location, history = window.history) {
    const params = new URLSearchParams(location.search);
    const authcode = params.get("authcode");
    if (!authcode) return;
    try {
        const data = await api.postToAPI({ action: "clientLogin", authcode });
        if (data && data.clientLogin && data.clientLogin.result === "Success") {
            api.cookie(C_NAME, data.clientLogin.username, { path: "/" });
            api.cookie(C_ID, data.clientLogin.userid, { path: "/" });
        }
    } catch {
        // A failed login just leaves the page logged out.
    }
    params.delete("authcode");
    const rest = params.toString();
    history.replaceState(null, "", location.pathname + (rest ? `?${rest}` : "") + location.hash);
}

/** Goes to WikiTree to log in, and comes back to this page. */
export function appsLogin() {
    const form = document.createElement("form");
    form.method = "POST";
    form.action = "https://api.wikitree.com/api.php";
    for (const [name, value] of [["action", "clientLogin"], ["returnURL", window.location.href.replace(/[?#].*$/, "")]]) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = value;
        form.appendChild(input);
    }
    document.body.appendChild(form);
    form.submit();
}

export async function logout(api) {
    const gone = { path: "/", expires: new Date("Thu, 01 Jan 1970 00:00:01 GMT") };
    api.cookie(C_NAME, "", gone);
    api.cookie(C_ID, "", gone);
    try {
        await api.postToAPI({ appId: "LoginManager", action: "clientLogin", doLogout: 1 });
    } catch {
        // The cookies are already cleared.
    }
    window.location.reload();
}

/** Draws "Logged out" with an Apps button, or "Logged in as ..." with a log out link. */
export function renderLogin(box, api) {
    box.textContent = "";
    const user = currentUser(api);
    const state = document.createElement("span");
    state.className = user ? "state is-in" : "state";
    state.textContent = user ? `Logged in as ${user.name}` : "Logged out";
    box.appendChild(state);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-secondary btn-sm";
    if (user) {
        button.textContent = "Log out";
        button.title = "Log out of the WikiTree Apps";
        button.addEventListener("click", () => logout(api));
    } else {
        button.textContent = "Apps";
        button.title = "Log in to the WikiTree Apps, so private profiles you are allowed to see can be read";
        button.addEventListener("click", appsLogin);
    }
    box.appendChild(button);
}
