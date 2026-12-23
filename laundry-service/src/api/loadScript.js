const loading = {};

// Adds an outside script to the page once, however many times it's asked for.
export function loadScript(url) {
    if (!loading[url]) {
        loading[url] = new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = url;
            script.onload = resolve;
            script.onerror = () => {
                script.remove();
                delete loading[url]; // Let the next visit try again
                reject(new Error("Script didn't load"));
            };
            document.head.appendChild(script);
        });
    }
    return loading[url];
}
