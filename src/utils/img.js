// Asks Cloudinary for a smaller, optimised copy (right size, modern format). Other hosts are returned unchanged.
export const imgUrl = (url, width = 400) => {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  return url.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width}/`);
};
