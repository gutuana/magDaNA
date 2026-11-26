function Strand({ sequence }) {
  return (
    <span className="strand">
      {sequence.split('').map((base, i) => (
        <span key={i} className={`base base-${base}`}>
          {base}
        </span>
      ))}
    </span>
  )
}

export default Strand
