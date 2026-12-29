import EmailMe from './EmailMe';

/** My name and a way to reach me, in whichever part of the page is still up. */
export default function Lifeline() {
  return (
    <div className="lifeline">
      <span>Utsab Pant</span>
      <EmailMe />
    </div>
  );
}
