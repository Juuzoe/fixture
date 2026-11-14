// Home has the same shape as the frame's own loading state. Its own file is what gives a navigation to Home a boundary
// directly under the page, so the page can stream in under the nav without blocking the click.
export { default } from "../loading";
