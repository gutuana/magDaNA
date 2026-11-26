function ImagePreview({ src, caption }) {
  return (
    <figure className="image-preview">
      <img src={src} alt={caption} />
      <figcaption>{caption}</figcaption>
    </figure>
  )
}

export default ImagePreview
