import Contact from '../components/Contact';
import PageHead from '../components/PageHead';
import PayModel from '../components/PayModel';
import SEO from '../components/SEO';

export default function Payments() {
  return (
    <>
      <SEO
        title="How a customer gets charged twice"
        description="Play the bad luck in a payment: try to charge a customer twice, then find the design that prevents it. A small model checks every way it can go, in your browser."
        path="/payments"
        image="/social.png"
      />
      <PageHead>
        <h1>How a customer gets charged twice</h1>
        <p>
          You press Pay, and nothing happens. So you press again. Behind that button is a problem
          that every online shop has to solve. Here you can cause it first, and then prevent it.
        </p>
      </PageHead>
      <PayModel />
      <Contact />
    </>
  );
}
