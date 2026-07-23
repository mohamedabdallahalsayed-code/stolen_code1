/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",

  // Append a trailing slash to every route so that deep links resolve correctly
  // as directory-based file paths inside the native WebView asset bundle.
  trailingSlash: true,

  // Disable Next.js server-side image optimisation; the mobile WebView has no
  // server to proxy image requests through.
  images: {
    unoptimized: true,
  },

};

export default nextConfig;
