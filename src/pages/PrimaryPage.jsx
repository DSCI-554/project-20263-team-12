export const FIGMA_URL = 'https://www.figma.com/design/l6pUPGYp7gmgnmVtHfBrcu/ChargeReach-LA?node-id=3-2';
const DESIGN_IMAGE = `${import.meta.env.BASE_URL}design/primary-challenge.png`;

export default function PrimaryPage() {
  return (
    <div className="cr-primary">
      <div className="cr-primary-heading">
        <div>
          <h1>Need vs. supply</h1>
          <p>Renter households and competition-adjusted access to public fast charging.</p>
        </div>
        <a href={FIGMA_URL} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-info">
          Open design in Figma ↗
        </a>
      </div>
      <div className="cr-preview-note" id="primary-preview-note">
        <span className="badge cr-badge">Figma design preview</span>
        Member 3’s design for the primary challenge. The map and controls below are a static preview.
      </div>
      <figure className="cr-design-preview" aria-describedby="primary-preview-note">
        <a href={DESIGN_IMAGE} target="_blank" rel="noopener noreferrer" aria-label="Open full-size Need vs. supply design image">
          <img src={DESIGN_IMAGE} width="3200" height="1900"
            alt="Member 3’s Need vs. supply design: bivariate renter-share and shared-supply map, raw-versus-shared comparison chart, and priority-tract list." />
        </a>
        <figcaption>Exported from Member 3’s Figma frame. Open the image to inspect it at full size.</figcaption>
      </figure>
    </div>
  );
}
