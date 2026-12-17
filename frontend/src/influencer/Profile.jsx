import { Result, useData } from "../shared/market.jsx"
import { bindProfile } from "../shared/profile.js"
import { useLayoutEffect } from "react"
export default function InfluencerProfile({ user }) {
  const query = useData(user.role + "/profile", { refetchOnWindowFocus: false })
  return <Result query={query}>{(data) => <ProfileForm user={user} profile={data.profile} />}</Result>
}
function ProfileForm({ user, profile }) {
  useLayoutEffect(() => {
    const save = bindProfile(user, profile)
    let step = 0
    const steps = [0, 1, 2, 3].map((i) => document.getElementById("step-" + i))
    const bars = document.querySelectorAll("[data-bar]")
    const stepLabel = document.getElementById("stepLabel")
    const nextBtn = document.getElementById("nextBtn")
    const nextLabel = document.getElementById("nextLabel")
    const prevBtn = document.getElementById("prevBtn")
    const topBackBtn = document.getElementById("topBackBtn")

    function renderStep(n) {
      step = Math.max(0, Math.min(3, n))
      steps.forEach((el, i) => (el.hidden = i !== step))
      bars.forEach((bar, i) => {
        bar.className = i <= step ? "h-2 rounded-full bg-primary" : "h-2 rounded-full bg-light-surface-low"
      })
      stepLabel.textContent = "Step " + (step + 1) + " of 4"
      nextLabel.textContent = step === 3 ? "Finish" : "Next"
      prevBtn.disabled = step === 0
      prevBtn.classList.toggle("opacity-40", step === 0)
    }

    nextBtn.addEventListener("click", () => (step < 3 ? renderStep(step + 1) : save()))
    prevBtn.addEventListener("click", () => renderStep(step - 1))
    topBackBtn.addEventListener("click", () =>
      step ? renderStep(step - 1) : location.assign("dashboard.html"),
    )

    const nicheCount = document.getElementById("nicheCount")
    document.querySelectorAll("[data-niche]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const active = btn.getAttribute("aria-pressed") === "true"
        const selected = document.querySelectorAll('[data-niche][aria-pressed="true"]').length
        if (!active && selected >= 3) return
        btn.setAttribute("aria-pressed", active ? "false" : "true")
        btn.className = !active
          ? "h-11 px-lg rounded-full bg-primary text-on-primary font-label text-label-sm"
          : "h-11 px-lg rounded-full bg-light-surface border border-light-outline-strong text-light-on-surface font-label text-label-sm"
        nicheCount.textContent = document.querySelectorAll('[data-niche][aria-pressed="true"]').length + "/3"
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
              Step 1 of 4
            </span>
          </div>

          <div
            className="grid grid-cols-4 gap-xs"
            role="progressbar"
            aria-valuemin="1"
            aria-valuemax="4"
            aria-valuenow="1"
          >
            <div data-bar="0" className="h-2 rounded-full bg-primary" />
            <div data-bar="1" className="h-2 rounded-full bg-light-surface-low" />
            <div data-bar="2" className="h-2 rounded-full bg-light-surface-low" />
            <div data-bar="3" className="h-2 rounded-full bg-light-surface-low" />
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
            <h1 className="font-headline text-headline-lg text-light-on-surface">Personal profile</h1>
            <p className="font-body text-body-md text-light-on-surface-muted">
              Introduce yourself to brands looking for authentic creators.
            </p>
          </div>

          <div className="flex items-center gap-lg">
            <label className="cursor-pointer text-primary">
              <img id="profileImage" hidden className="w-20 h-20 rounded-full object-cover" alt="Profile" />
              Upload image
              <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" />
            </label>
            <div className="flex flex-col gap-xs">
              <span className="font-title text-title-md text-light-on-surface">Profile photo</span>
              <span className="font-body text-body-sm text-light-on-surface-muted">
                Choose a photo that shows your face clearly.
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-lg">
            <label className="flex flex-col gap-sm">
              <span className="font-label text-label-lg text-light-on-surface">Display name</span>
              <input
                data-field="displayName"
                type="text"
                className="w-full h-12 px-lg rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-sm">
              <span className="font-label text-label-lg text-light-on-surface">Bio</span>
              <textarea
                data-field="bio"
                rows="3"
                className="w-full p-lg rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>

            <div className="grid grid-cols-3 gap-sm">
              <label className="flex flex-col gap-sm">
                <span className="font-label text-label-sm text-light-on-surface">City</span>
                <input
                  data-field="city"
                  type="text"
                  className="w-full h-12 px-md rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-sm">
                <span className="font-label text-label-sm text-light-on-surface">Gender</span>
                <select
                  data-field="gender"
                  className="w-full h-12 px-sm rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option>Female</option>
                  <option>Male</option>
                  <option>Other</option>
                </select>
              </label>
              <label className="flex flex-col gap-sm">
                <span className="font-label text-label-sm text-light-on-surface">Age</span>
                <input
                  data-field="age"
                  type="number"
                  className="w-full h-12 px-md rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md tabular-nums focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
            </div>
          </div>
        </section>

        <section id="step-1" hidden className="flex flex-col gap-xl my-auto py-xl">
          <div className="flex flex-col gap-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">Social accounts</h1>
            <p className="font-body text-body-md text-light-on-surface-muted">
              Enter your handles and follower counts as whole numbers.
            </p>
          </div>

          <div className="flex flex-col gap-md">
            <div className="bg-light-surface rounded-lg p-lg border border-secondary flex flex-col gap-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-sm">
                  <span className="w-9 h-9 rounded-md bg-accent-container text-on-accent-container flex items-center justify-center">
                    <i data-lucide="instagram" className="w-5 h-5" />
                  </span>
                  <span className="font-title text-title-md text-light-on-surface">Instagram</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <input
                  data-field="Instagram"
                  type="text"
                  aria-label="Instagram username"
                  className="h-11 px-md rounded-md bg-light-surface-low text-light-on-surface border border-light-outline font-body text-body-sm"
                />
                <input
                  data-field="InstagramCount"
                  type="text"
                  aria-label="Instagram followers"
                  className="h-11 px-md rounded-md bg-light-surface-low text-light-on-surface border border-light-outline font-body text-body-sm tabular-nums"
                />
              </div>
            </div>

            <div className="bg-light-surface rounded-lg p-lg border border-light-outline flex flex-col gap-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-sm">
                  <span className="w-9 h-9 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center">
                    <i data-lucide="music-2" className="w-5 h-5" />
                  </span>
                  <span className="font-title text-title-md text-light-on-surface">TikTok</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <input
                  data-field="TikTok"
                  type="text"
                  placeholder="@username"
                  aria-label="TikTok username"
                  className="h-11 px-md rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-sm"
                />
                <input
                  data-field="TikTokCount"
                  type="text"
                  placeholder="Followers"
                  aria-label="TikTok followers"
                  className="h-11 px-md rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-sm tabular-nums"
                />
              </div>
            </div>

            <div className="bg-light-surface rounded-lg p-lg border border-light-outline flex flex-col gap-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-sm">
                  <span className="w-9 h-9 rounded-md bg-error-container text-on-error-container flex items-center justify-center">
                    <i data-lucide="youtube" className="w-5 h-5" />
                  </span>
                  <span className="font-title text-title-md text-light-on-surface">YouTube</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <input
                  data-field="YouTube"
                  type="text"
                  placeholder="Channel handle"
                  aria-label="YouTube channel"
                  className="h-11 px-md rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-sm"
                />
                <input
                  data-field="YouTubeCount"
                  type="text"
                  placeholder="Subscribers"
                  aria-label="YouTube subscribers"
                  className="h-11 px-md rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-sm tabular-nums"
                />
              </div>
            </div>

            <div className="bg-light-surface rounded-lg p-lg border border-light-outline flex flex-col gap-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-sm">
                  <span className="w-9 h-9 rounded-md bg-info-container text-on-info-container flex items-center justify-center">
                    <i data-lucide="facebook" className="w-5 h-5" />
                  </span>
                  <span className="font-title text-title-md text-light-on-surface">Facebook</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <input
                  data-field="Facebook"
                  type="text"
                  placeholder="Page name"
                  aria-label="Facebook page"
                  className="h-11 px-md rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-sm"
                />
                <input
                  data-field="FacebookCount"
                  type="text"
                  placeholder="Followers"
                  aria-label="Facebook followers"
                  className="h-11 px-md rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-sm tabular-nums"
                />
              </div>
            </div>
          </div>
        </section>

        <section id="step-2" hidden className="flex flex-col gap-xl my-auto py-xl">
          <div className="flex flex-col gap-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">Pick your niches</h1>
            <p className="font-body text-body-md text-light-on-surface-muted">
              Select up to 3 categories that best match your content (
              <span id="nicheCount" className="font-label text-primary tabular-nums">
                2/3
              </span>{" "}
              selected).
            </p>
          </div>

          <div className="flex flex-wrap gap-md">
            <button
              type="button"
              data-niche="true"
              aria-pressed="true"
              className="h-11 px-lg rounded-full bg-primary text-on-primary font-label text-label-sm"
            >
              Beauty
            </button>
            <button
              type="button"
              data-niche="true"
              aria-pressed="true"
              className="h-11 px-lg rounded-full bg-primary text-on-primary font-label text-label-sm"
            >
              Lifestyle
            </button>
            <button
              type="button"
              data-niche="false"
              aria-pressed="false"
              className="h-11 px-lg rounded-full bg-light-surface border border-light-outline-strong text-light-on-surface font-label text-label-sm"
            >
              Fashion
            </button>
            <button
              type="button"
              data-niche="false"
              aria-pressed="false"
              className="h-11 px-lg rounded-full bg-light-surface border border-light-outline-strong text-light-on-surface font-label text-label-sm"
            >
              Food
            </button>
            <button
              type="button"
              data-niche="false"
              aria-pressed="false"
              className="h-11 px-lg rounded-full bg-light-surface border border-light-outline-strong text-light-on-surface font-label text-label-sm"
            >
              Tech
            </button>
            <button
              type="button"
              data-niche="false"
              aria-pressed="false"
              className="h-11 px-lg rounded-full bg-light-surface border border-light-outline-strong text-light-on-surface font-label text-label-sm"
            >
              Gaming
            </button>
            <button
              type="button"
              data-niche="false"
              aria-pressed="false"
              className="h-11 px-lg rounded-full bg-light-surface border border-light-outline-strong text-light-on-surface font-label text-label-sm"
            >
              Fitness
            </button>
            <button
              type="button"
              data-niche="false"
              aria-pressed="false"
              className="h-11 px-lg rounded-full bg-light-surface border border-light-outline-strong text-light-on-surface font-label text-label-sm"
            >
              Travel
            </button>
            <button
              type="button"
              data-niche="false"
              aria-pressed="false"
              className="h-11 px-lg rounded-full bg-light-surface border border-light-outline-strong text-light-on-surface font-label text-label-sm"
            >
              Comedy
            </button>
            <button
              type="button"
              data-niche="false"
              aria-pressed="false"
              className="h-11 px-lg rounded-full bg-light-surface border border-light-outline-strong text-light-on-surface font-label text-label-sm"
            >
              Education
            </button>
          </div>
        </section>

        <section id="step-3" hidden className="flex flex-col gap-xl my-auto py-xl">
          <div className="flex flex-col gap-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">Pricing & portfolio</h1>
            <p className="font-body text-body-md text-light-on-surface-muted">
              Set your starting rates in PKR and showcase up to 6 past works.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-sm">
            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-sm text-light-on-surface">Post (PKR)</span>
              <input
                data-field="post"
                type="number"
                className="h-12 px-md rounded-md bg-light-surface border border-light-outline-strong font-body text-body-md tabular-nums focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>
            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-sm text-light-on-surface">Story (PKR)</span>
              <input
                data-field="story"
                type="number"
                className="h-12 px-md rounded-md bg-light-surface border border-light-outline-strong font-body text-body-md tabular-nums focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>
            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-sm text-light-on-surface">Reel (PKR)</span>
              <input
                data-field="reel"
                type="number"
                className="h-12 px-md rounded-md bg-light-surface border border-light-outline-strong font-body text-body-md tabular-nums focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>
          </div>

          <div className="flex flex-col gap-sm">
            <span className="font-label text-label-lg text-light-on-surface">Portfolio (up to 6 items)</span>
            <div className="grid grid-cols-3 gap-sm" id="gallery" />
            <input
              type="file"
              aria-label="Add portfolio image"
              data-gallery
              accept="image/png,image/jpeg,image/webp"
            />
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
