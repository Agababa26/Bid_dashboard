/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: false,
  // the MongoDB driver (Postback report sync) runs as a normal Node package, not bundled
  experimental: { serverComponentsExternalPackages: ['mongodb'] },
};
