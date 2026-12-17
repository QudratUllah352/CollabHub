import Marketplace from "./Marketplace.jsx"
import { Install } from "../PwaControls.jsx"
import SiteLayout from "./SiteLayout.jsx"
import { Steps } from "./HowItWorks.jsx"
import { Features } from "./Businesses.jsx"
import { Plans } from "./Pricing.jsx"
import { Questions } from "./FAQ.jsx"
export default function Landing({ mobile = false }) {
  return (
    <SiteLayout mobile={mobile}>
      <Marketplace />
      <Steps />
      <Features />

      <Plans />
      <section className="install-strip">
        <div>
          <h2>CollabHub on your home screen</h2>
          <p>Opt in to notifications and read the FAQ offline.</p>
        </div>
        <Install />
      </section>
      <Questions />
    </SiteLayout>
  )
}
