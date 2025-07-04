
import { NavLink, useRouteError } from 'react-router-dom'
import './styles/ErrorPage.css'
import { memo } from 'react'

const ErrorPage = memo(() => {

    const error = useRouteError()

    return(
        <div>
            <h1>Oops ! an error occured.</h1>
        {error && <p>{error.data}</p>}
        <NavLink to="/" ><button>Go Home</button></NavLink>
        </div>

    )
})

export default ErrorPage
