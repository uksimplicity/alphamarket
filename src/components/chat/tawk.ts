type TawkApi = {
  onLoad?: () => void;
  maximize?: () => void;
  showWidget?: () => void;
  hideWidget?: () => void;
  setChatInputMessage?: (message: string, callback: (error?: unknown) => void) => void;
};

declare global {
  interface Window { Tawk_API?: TawkApi; Tawk_LoadStart?: Date }
}

let loading: Promise<TawkApi> | undefined;

export function loadTawk(): Promise<TawkApi> {
  if (loading) return loading;
  loading = new Promise<TawkApi>((resolve, reject) => {
    const api = window.Tawk_API = window.Tawk_API || {};
    const script = document.createElement("script");
    let finished = false;
    const fail = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      script.remove();
      loading = undefined;
      reject(new Error("Live chat could not be loaded. Please try again or use WhatsApp."));
    };
    const timeout = window.setTimeout(fail, 15000);
    api.onLoad = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      resolve(api);
    };
    window.Tawk_LoadStart = new Date();
    script.async = true;
    script.src = "https://embed.tawk.to/6b10fbde9b47fd3cfd0868e5/1k8t5fo5p";
    script.charset = "UTF-8";
    script.crossOrigin = "anonymous";
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return loading;
}

