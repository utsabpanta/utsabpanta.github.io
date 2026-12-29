import CopyButton from './CopyButton';
import { EMAIL, GITHUB, LINKEDIN } from '../data/site';

/** The end of every page but a post, which ends with the next ones to read. */
export default function Contact() {
  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <div className="wrap contact__inner" data-reveal="">
        <div>
          <h2 id="contact-title">Say hello</h2>
          <p>
            Want to collaborate on a project, or just have a coffee chat? I’d like to hear from you.
          </p>
        </div>
        <div>
          <p className="contact__address">
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </p>
          <div className="actions">
            <CopyButton className="text-button contact__copy" text={() => EMAIL}>
              Copy address
            </CopyButton>
            <a href={LINKEDIN}>LinkedIn</a>
            <a href={GITHUB}>GitHub</a>
          </div>
        </div>
      </div>
    </section>
  );
}
