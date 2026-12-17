import { Result, useData } from "../shared/market.jsx"
import { bindProfile } from "../shared/profile.js"
import { useLayoutEffect } from "react"
export default function BusinessProfile({ user }) {
  const query = useData(user.role + "/profile", { refetchOnWindowFocus: false })
  return <Result query={query}>{(data) => <ProfileForm user={user} profile={data.profile} />}</Result>
}
function ProfileForm({ user, profile }) {
  useLayoutEffect(() => {
    const save = bindProfile(user, profile)
    let step = 0
    const steps = [0, 1, 2].map((i) => document.getElementById("step-" + i))
    const stepLabel = document.getElementById("stepLabel")
    const progressFill = document.getElementById("progressFill")
    const nextBtn = document.getElementById("nextBtn")
    const nextLabel = document.getElementById("nextLabel")
    const prevBtn = document.getElementById("prevBtn")
    const topBackBtn = document.getElementById("topBackBtn")

    function renderStep(n) {
      step = Math.max(0, Math.min(2, n))
      steps.forEach((el, i) => (el.hidden = i !== step))
      stepLabel.textContent = "Step " + (step + 1) + " of 3"
      progressFill.className =
        step === 0
          ? "h-full w-1/3 rounded-full bg-primary transition duration-surface-enter"
          : step === 1
            ? "h-full w-2/3 rounded-full bg-primary transition duration-surface-enter"
            : "h-full w-full rounded-full bg-primary transition duration-surface-enter"
      nextLabel.textContent = step === 2 ? "Finish" : "Next"
      prevBtn.disabled = step === 0
      prevBtn.classList.toggle("opacity-40", step === 0)
    }

    nextBtn.addEventListener("click", () => (step < 2 ? renderStep(step + 1) : save()))
    prevBtn.addEventListener("click", () => renderStep(step - 1))
    topBackBtn.addEventListener("click", () =>
      step ? renderStep(step - 1) : location.assign("dashboard.html"),
    )

    const slider = document.getElementById("budgetSlider")
    const readout = document.getElementById("budgetReadout")
    slider.addEventListener("input", () => {
      readout.textContent = "PKR " + Number(slider.value).toLocaleString("en-US")
    })

    document.querySelectorAll("[data-chip-toggle]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const active = chip.getAttribute("aria-pressed") === "true"
        chip.setAttribute("aria-pressed", active ? "false" : "true")
        chip.className = !active
          ? "inline-flex items-center gap-sm h-11 px-lg rounded-full bg-primary text-on-primary font-label text-label-sm"
          : "inline-flex items-center gap-sm h-11 px-lg rounded-full bg-light-surface border border-light-outline-strong text-light-on-surface font-label text-label-sm"
      })
    })

    renderStep(0)
  }, [])
  return (
    <>
      <main className="min-h-[884px] w-full max-w-md mx-auto flex flex-col justify-between px-2xl py-2xl">
        <header className="flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <button
              id="topBackBtn"
              type="button"
              aria-label="Go back"
              className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong hover:bg-light-surface-low transition duration-state-change"
            >
              <i data-lucide="arrow-left" className="w-5 h-5" aria-hidden="true" />
            </button>
            <span id="stepLabel" className="font-label text-label-sm text-primary tabular-nums">
              Step 1 of 3
            </span>
          </div>

          <div
            className="w-full h-2 rounded-full bg-light-surface-low overflow-hidden"
            role="progressbar"
            aria-valuemin="1"
            aria-valuemax="3"
            aria-valuenow="1"
          >
            <div
              id="progressFill"
              className="h-full w-1/3 rounded-full bg-primary transition duration-surface-enter"
            />
          </div>
        </header>
        <p className="text-sm text-light-on-surface-muted">
          <span role="status" id="profileStatus" />{" "}
          <a className="text-primary" href="dashboard.html">
            Go to dashboard
          </a>
        </p>

        <section id="step-0" className="flex flex-col gap-xl my-auto py-xl">
          <div className="flex flex-col gap-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Tell us about your business
            </h1>
            <p className="font-body text-body-md text-light-on-surface-muted">
              Creators see this profile when you send campaign offers.
            </p>
          </div>

          <div className="flex items-center gap-lg">
            <label className="cursor-pointer text-primary">
              <img id="profileImage" hidden className="w-20 h-20 rounded-full object-cover" alt="Profile" />
              Upload image
              <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" />
            </label>
            <div className="flex flex-col gap-xs">
              <span className="font-title text-title-md text-light-on-surface">Business logo</span>
              <span className="font-body text-body-sm text-light-on-surface-muted">
                PNG or JPG, square 400×400px
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-lg">
            <label className="flex flex-col gap-sm">
              <span className="font-label text-label-lg text-light-on-surface">Business name</span>
              <input
                data-field="businessName"
                type="text"
                placeholder="e.g. Studio Bloom Skincare"
                className="w-full h-12 px-lg rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-sm">
              <span className="font-label text-label-lg text-light-on-surface">Category</span>
              <select
                data-field="category"
                className="w-full h-12 px-lg rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <option>Food</option>
                <option>Fashion</option>
                <option>Beauty</option>
                <option>Tech</option>
                <option>Fitness</option>
                <option>Education</option>
                <option>Travel</option>
                <option>Other</option>
              </select>
            </label>

            <label className="flex flex-col gap-sm">
              <span className="font-label text-label-lg text-light-on-surface">Short description</span>
              <textarea
                data-field="description"
                rows="3"
                placeholder="What does your brand offer?"
                className="w-full p-lg rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>
          </div>
        </section>

        <section id="step-1" hidden className="flex flex-col gap-xl my-auto py-xl">
          <div className="flex flex-col gap-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">Location & contact</h1>
            <p className="font-body text-body-md text-light-on-surface-muted">
              Help local creators find your brand and verify your online presence.
            </p>
          </div>

          <div className="flex flex-col gap-lg">
            <label className="flex flex-col gap-sm">
              <span className="font-label text-label-lg text-light-on-surface">City</span>
              <div className="relative flex items-center">
                <span aria-hidden="true" className="absolute left-lg text-light-on-surface-muted">
                  <i data-lucide="map-pin" className="w-5 h-5" />
                </span>
                <input
                  data-field="city"
                  type="text"
                  placeholder="Lahore, Karachi, Islamabad..."
                  className="w-full h-12 pl-4xl pr-lg rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </div>
            </label>

            <label className="flex flex-col gap-sm">
              <span className="font-label text-label-lg text-light-on-surface">Street address</span>
              <input
                data-field="address"
                type="text"
                placeholder="Office or store address"
                className="w-full h-12 px-lg rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-sm">
              <span className="font-label text-label-lg text-light-on-surface">Website</span>
              <div className="relative flex items-center">
                <span aria-hidden="true" className="absolute left-lg text-light-on-surface-muted">
                  <i data-lucide="globe" className="w-5 h-5" />
                </span>
                <input
                  data-field="website"
                  type="url"
                  placeholder="https://yourbrand.com"
                  className="w-full h-12 pl-4xl pr-lg rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </div>
            </label>

            <label className="flex flex-col gap-sm">
              <span className="font-label text-label-lg text-light-on-surface">Instagram page</span>
              <div className="relative flex items-center">
                <span aria-hidden="true" className="absolute left-lg text-light-on-surface-muted">
                  <i data-lucide="instagram" className="w-5 h-5" />
                </span>
                <input
                  data-field="instagram"
                  type="text"
                  placeholder="@yourbrand"
                  className="w-full h-12 pl-4xl pr-lg rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </div>
            </label>

            <label className="flex flex-col gap-sm">
              <span className="font-label text-label-lg text-light-on-surface">Facebook page</span>
              <div className="relative flex items-center">
                <span aria-hidden="true" className="absolute left-lg text-light-on-surface-muted">
                  <i data-lucide="facebook" className="w-5 h-5" />
                </span>
                <input
                  data-field="facebook"
                  type="text"
                  placeholder="fb.com/yourbrand"
                  className="w-full h-12 pl-4xl pr-lg rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </div>
            </label>
          </div>
        </section>

        <section id="step-2" hidden className="flex flex-col gap-xl my-auto py-xl">
          <div className="flex flex-col gap-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">Campaign preferences</h1>
            <p className="font-body text-body-md text-light-on-surface-muted">
              We'll recommend creators that match your typical budget and audience.
            </p>
          </div>

          <div className="bg-light-surface rounded-lg p-lg border border-light-outline flex flex-col gap-md">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-lg text-light-on-surface">Typical campaign budget</span>
              <span id="budgetReadout" className="font-title text-title-md text-primary tabular-nums">
                PKR 75,000
              </span>
            </div>
            <input
              data-field="budget"
              id="budgetSlider"
              type="range"
              min="5000"
              max="500000"
              step="5000"
              className="w-full accent-primary cursor-pointer"
            />
            <div className="flex items-center justify-between text-light-on-surface-muted">
              <span className="font-body text-body-sm tabular-nums">PKR 5,000</span>
              <span className="font-body text-body-sm tabular-nums">PKR 500,000</span>
            </div>
          </div>

          <div className="flex flex-col gap-sm">
            <span className="font-label text-label-lg text-light-on-surface">Preferred platforms</span>
            <div className="flex flex-wrap gap-sm">
              <button
                type="button"
                data-chip-toggle="true"
                aria-pressed="true"
                className="inline-flex items-center gap-sm h-11 px-lg rounded-full bg-primary text-on-primary font-label text-label-sm"
              >
                <i data-lucide="instagram" className="w-4 h-4" aria-hidden="true" />
                <span>Instagram</span>
              </button>
              <button
                type="button"
                data-chip-toggle="true"
                aria-pressed="true"
                className="inline-flex items-center gap-sm h-11 px-lg rounded-full bg-primary text-on-primary font-label text-label-sm"
              >
                <i data-lucide="music-2" className="w-4 h-4" aria-hidden="true" />
                <span>TikTok</span>
              </button>
              <button
                type="button"
                data-chip-toggle="false"
                aria-pressed="false"
                className="inline-flex items-center gap-sm h-11 px-lg rounded-full bg-light-surface border border-light-outline-strong text-light-on-surface font-label text-label-sm"
              >
                <i data-lucide="youtube" className="w-4 h-4" aria-hidden="true" />
                <span>YouTube</span>
              </button>
              <button
                type="button"
                data-chip-toggle="false"
                aria-pressed="false"
                className="inline-flex items-center gap-sm h-11 px-lg rounded-full bg-light-surface border border-light-outline-strong text-light-on-surface font-label text-label-sm"
              >
                <i data-lucide="facebook" className="w-4 h-4" aria-hidden="true" />
                <span>Facebook</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-md">
            <label className="flex flex-col gap-sm">
              <span className="font-label text-label-lg text-light-on-surface">Target age</span>
              <select
                data-field="audienceAge"
                className="w-full h-12 px-md rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <option>18 – 24</option>
                <option>18 – 34</option>
                <option>25 – 44</option>
                <option>All ages</option>
              </select>
            </label>
            <label className="flex flex-col gap-sm">
              <span className="font-label text-label-lg text-light-on-surface">Target gender</span>
              <select
                data-field="audienceGender"
                className="w-full h-12 px-md rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <option>Female</option>
                <option>Male</option>
                <option>All genders</option>
              </select>
            </label>
          </div>
        </section>

        <footer className="grid grid-cols-2 gap-md pt-md">
          <button
            id="prevBtn"
            type="button"
            className="h-12 px-lg rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-label text-label-lg hover:bg-light-surface-low transition duration-state-change"
          >
            <span>Back</span>
          </button>
          <button
            id="nextBtn"
            type="button"
            className="h-12 px-lg rounded-md bg-primary text-on-primary font-label text-label-lg shadow-sm hover:opacity-95 transition duration-state-change"
          >
            <span id="nextLabel">Next</span>
          </button>
        </footer>
      </main>
    </>
  )
}
