/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } }, // product image uploads
};

export default nextConfig;
