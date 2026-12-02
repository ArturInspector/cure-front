import { href } from '../router.js';

export default function NotFound() {
  return (
    <div className="wrap page">
      <h1>Nothing here.</h1>
      <a className="btn btn-quiet" href={href('/')}>
        Back to work
      </a>
    </div>
  );
}
