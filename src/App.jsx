import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { Suspense, lazy } from 'react'
import Loader from './components/UI/Loader'

const Home = lazy(() => import('./pages/Home'))
const About = lazy(() => import('./pages/About'))
const Country = lazy(() => import('./pages/Country'))
const Contact = lazy(() => import('./pages/Contact'))
const ErrorPage = lazy(() => import('./pages/ErrorPage'))
const AppLayout = lazy(() => import('./components/layout/AppLayout'))
const CountryDetails = lazy(() => import('./components/layout/CountryDetails'))


const router = createBrowserRouter([

  {
    path:'/',
    element: <AppLayout />,
    errorElement: <ErrorPage />,
    children: [
      {
        path:'/',
        element:<Home />
      },
      {
        path:'about',
        element:<About />
      },
      {
        path:'country',
        element:<Country />
      },
      {
        path:'country/:id',
        element:<CountryDetails />
      },
      {
        path:'contact',
        element:<Contact />
      }
    ]
  }
])

const App = () => {
  return (
   <Suspense fallback={<Loader />}>
      <RouterProvider router={router} />
    </Suspense>)
}

export default App
