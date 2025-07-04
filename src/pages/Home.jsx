import { NavLink } from 'react-router-dom';
import About from './About';
import './styles/Home.css';
import { memo } from 'react';

const Home = memo(() => {
  return (
    <>
      <main className='hero-section main'>
        <div className='container grid grid-two-cols'>
          <div className='hero-content'>
            <h1 className='heading-xl'>
              Explore <span className='brand-name'>Altas</span>, One <span className='brand-name'>Orbit</span> at a Time
            </h1>
            <p className='paragraph'>
              Discover the history, culture, and beauty of every nation. Sort, search, and filter through countries to find the details you need.
            </p>
            <NavLink to='/country'>
              <button className='explore-btn'>
                <span className="IconContainer">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 156 78" className="telescope">
                    <path
                      fill="url(#telescope-grad-0)"
                      d="M10.3968 78C10.6002 78 32 72.831 32 72.831C29.5031 68.7434 27.3945 63.5193 26.0258 57.947C24.6386 52.3381 24.0837 46.7841 24.3982 42L3.38683 47.0957C0.0205717 47.9206 -1.0152 55.4725 1.09333 63.9959C3.05409 72.0061 7.10469 78 10.3968 78Z"
                    />
                    <path
                      fill="url(#telescope-grad-1)"
                      d="M63.0824 25L34.8099 32.0351C33.7675 32.2957 32.8714 33.0215 32.1582 34.1382C31.6096 34.9943 31.1524 36.0738 30.8049 37.3393C30.5489 38.2513 30.366 39.2563 30.238 40.3544C29.6894 44.7839 30.0734 50.5348 31.5547 56.6207C33.0177 62.7067 35.2854 67.9925 37.7725 71.6587C38.3942 72.5707 39.016 73.371 39.6561 74.0596C40.5339 75.0274 41.43 75.7718 42.3078 76.2743C43.1307 76.7396 43.9536 77 44.74 77C45.0326 77 45.3252 76.9628 45.5995 76.8883L72.5919 70.1698L74 69.8164C69.867 64.1027 66.6484 56.1184 64.7282 48.1527C62.7532 39.9451 62.1497 31.8306 63.0094 25.3166C63.0458 25.2233 63.0643 25.1117 63.0824 25Z"
                    />
                    <path
                      fill="url(#telescope-grad-2)"
                      d="M155.865 50.9153L144.361 3.54791C143.844 1.43031 141.964 0 139.88 0C139.512 0 139.143 0.0371509 138.774 0.130028L75.0921 15.8448C74.3361 16.0306 73.654 16.4021 73.0271 16.9594C72.1239 17.7581 71.3493 18.9284 70.7411 20.3958C70.3537 21.3246 70.0403 22.3648 69.7823 23.4979C68.4731 29.2935 68.7683 37.7267 70.9621 46.7544C73.2115 55.9863 76.9358 63.7509 80.8447 68.2277C81.6375 69.1194 82.4303 69.8995 83.2229 70.5125C83.4259 70.6795 83.6654 70.8283 83.9051 70.9581C85.6752 71.9798 87.7955 72.2584 89.7865 71.7571L152.492 56.5065C154.962 55.912 156.474 53.4044 155.865 50.9153Z"
                    />
                    <defs>
                      <linearGradient id="telescope-grad-0" x1="0" y1="0" x2="156" y2="0" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="var(--accent)" />
                        <stop offset="100%" stopColor="var(--accent-dark)" />
                      </linearGradient>
                      <linearGradient id="telescope-grad-1" x1="0" y1="0" x2="156" y2="0" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="var(--accent)" />
                        <stop offset="100%" stopColor="var(--accent-dark)" />
                      </linearGradient>
                      <linearGradient id="telescope-grad-2" x1="0" y1="0" x2="156" y2="0" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="var(--accent)" />
                        <stop offset="100%" stopColor="var(--accent-dark)" />
                      </linearGradient>
                    </defs>
                  </svg>

                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 104 69" className="tripod">
                    <path strokeLinecap="round" strokeWidth="11" stroke="url(#tripod-grad-0)" d="M98.4336 63.3406L52 5.99991" />
                    <path strokeLinecap="round" strokeWidth="11" stroke="url(#tripod-grad-1)" d="M52.4336 6L6.00004 63.3407" />
                    <path strokeLinecap="round" strokeWidth="11" stroke="url(#tripod-grad-2)" d="M52 63L52 6" />
                    <defs>
                      <linearGradient id="tripod-grad-0" x1="0" y1="0" x2="104" y2="0" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="var(--accent)" />
                        <stop offset="100%" stopColor="var(--accent-dark)" />
                      </linearGradient>
                      <linearGradient id="tripod-grad-1" x1="0" y1="0" x2="104" y2="0" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="var(--accent)" />
                        <stop offset="100%" stopColor="var(--accent-dark)" />
                      </linearGradient>
                      <linearGradient id="tripod-grad-2" x1="0" y1="0" x2="104" y2="0" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="var(--accent)" />
                        <stop offset="100%" stopColor="var(--accent-dark)" />
                      </linearGradient>
                    </defs>
                  </svg>
                </span>
                <span className="text">Explore</span>
              </button>
            </NavLink>
          </div>

          <div className='hero-image'>
            <div className='banner-image'>
                          <div id="star-1">
                <div className="curved-corner-star">
                  <div id="curved-corner-bottomright"></div>
                  <div id="curved-corner-bottomleft"></div>
                </div>
                <div className="curved-corner-star">
                  <div id="curved-corner-topright"></div>
                  <div id="curved-corner-topleft"></div>
                </div>
              </div>

              <div id="star-2">
                <div className="curved-corner-star">
                  <div id="curved-corner-bottomright"></div>
                  <div id="curved-corner-bottomleft"></div>
                </div>
                <div className="curved-corner-star">
                  <div id="curved-corner-topright"></div>
                  <div id="curved-corner-topleft"></div>
                </div>
              </div>

              <div id="star-3">
                <div className="curved-corner-star">
                  <div id="curved-corner-bottomright"></div>
                  <div id="curved-corner-bottomleft"></div>
                </div>
                <div className="curved-corner-star">
                  <div id="curved-corner-topright"></div>
                  <div id="curved-corner-topleft"></div>
                </div>
              </div>

              <div id="star-4">
                <div className="curved-corner-star">
                  <div id="curved-corner-bottomright"></div>
                  <div id="curved-corner-bottomleft"></div>
                </div>
                <div className="curved-corner-star">
                  <div id="curved-corner-topright"></div>
                  <div id="curved-corner-topleft"></div>
                </div>
              </div>

              <div id="star-5">
                <div className="curved-corner-star">
                  <div id="curved-corner-bottomright"></div>
                  <div id="curved-corner-bottomleft"></div>
                </div>
                <div className="curved-corner-star">
                  <div id="curved-corner-topright"></div>
                  <div id="curved-corner-topleft"></div>
                </div>
              </div>

              <div id="star-6">
                <div className="curved-corner-star">
                  <div id="curved-corner-bottomright"></div>
                  <div id="curved-corner-bottomleft"></div>
                </div>
                <div className="curved-corner-star">
                  <div id="curved-corner-topright"></div>
                  <div id="curved-corner-topleft"></div>
                </div>
              </div>

              <div id="star-7">
                <div className="curved-corner-star">
                  <div id="curved-corner-bottomright"></div>
                  <div id="curved-corner-bottomleft"></div>
                </div>
                <div className="curved-corner-star">
                  <div id="curved-corner-topright"></div>
                  <div id="curved-corner-topleft"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <About />
    </>
  )
})

export default Home