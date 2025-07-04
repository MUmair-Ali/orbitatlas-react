
import { NavLink } from 'react-router-dom'
import './styles/Headers.css'
import { GiHamburgerMenu } from "react-icons/gi";
import { memo, useCallback, useMemo, useState } from 'react';

const Headers = memo(() => {

    const activeClass = useMemo( () => ({ isActive }) => isActive ? 'active' : '', [])

    const [show, setShow] = useState(false)

    const handleButtonToggle = useCallback(() => {
        return setShow(!show)
    }, [show])

    return(
        <header>
            <div className='container'>
                <div className='grid navbar-grid'>
                    <div className='logo-container'>
                        <NavLink to='/'>
                        <img src='./globe.png' alt='logo' />
                        <h1><span className='visually-hidden'>O</span>rbitAtlas</h1>
                        </NavLink>
                    </div>
                    <nav className={show ? "menu-mobile" : "menu-web"}>
                        <ul>
                            <li><NavLink className={activeClass} to='/'>Home</NavLink></li>
                            <li><NavLink className={activeClass} to='/about'>About</NavLink></li>
                            <li><NavLink className={activeClass} to='/country'>Country</NavLink></li>
                            <li><NavLink className={activeClass} to='/contact'>Contact</NavLink></li>
                        </ul>
                    </nav>
                    <div className='ham-menu'>
                        <button onClick={handleButtonToggle}>
                            <GiHamburgerMenu />
                        </button>
                    </div>
                </div>
            </div>
        </header>
    )
})

export default Headers