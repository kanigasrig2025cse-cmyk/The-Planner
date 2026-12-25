import character from "../assets/character.webp";

function BrandSection() {
  return (
    <div className="brand-section">
      <div className="brand-image">
        <img src={character} alt="ThePlanner character" />
      </div>

      <h2>Plan your learning. Shape your future</h2>
    </div>
  );
}

export default BrandSection;