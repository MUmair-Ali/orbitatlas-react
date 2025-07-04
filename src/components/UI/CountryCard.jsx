
import { NavLink } from 'react-router-dom'
import './styles/CountryCard.css'


const CountryCard = ({country}) => {

    const {flags, name, population, region, capital} = country

    return <li key={country.cca3} className='country-card card' >
            <div className='container-card bg-blue-box'>
                <img src={flags.svg} alt={flags.alt} />
                <div className='countryInfo'>
                    <p className='card-title'>{name.common.length > 10 ? name.common.substring(0, 10) + '...' : name.common}</p>
                    <p>
                        <span className='card-description'>Population: </span>
                        {population.toLocaleString()}
                    </p>
                    <p>
                        <span className='card-description'>Region: </span>
                        {region}
                    </p>
                    <p>
                        <span className='card-description'>Capital: </span>
                        {capital[0]}
                    </p>
                    <NavLink to={`/country/${name.common}`}>
                        <button className='button'>
                            <p className="button-text">Learn More</p> 
                            <p className="iconer">
                                <svg height="24" width="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M0 0h24v24H0z" fill="none"></path><path d="M16.172 11l-5.364-5.364 1.414-1.414L20 12l-7.778 7.778-1.414-1.414L16.172 13H4v-2z" fill="currentColor"></path>
                            </svg>
                            </p>  
                        </button>
                    </NavLink>
                </div>
            </div>
        </li>
}

export default CountryCard