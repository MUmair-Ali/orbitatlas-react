import './styles/About.css'
import countriesFact from '../api/countries.json'
import { memo } from 'react'

const About = memo(() => {

    return (
        <section className='section-about container'>
            <h2 className='container-title'>
                Interesting Facts
                <br/>
                about World
            </h2>
            <div className='gradient-cards'>
                {
                    countriesFact.map(currCountry => {
                        const {countryName, capital, population, interestingFact} = currCountry
                        return (
                               <div className='card' key={currCountry.id}>
                                    <div className='container-card bg-blue-box'>
                                        <p className='card-title'>{countryName}</p>
                                        <p>
                                            <span className='card-description'>Capital:</span>
                                            {capital}
                                        </p>
                                        <p>
                                            <span className='card-description'>Population:</span>
                                            {population}
                                        </p>
                                        <p>
                                            <span className='card-description'>Interesting Fact:</span>
                                            {interestingFact}
                                        </p>
                                    </div>
                                </div>
                        )
                    })
                }
            </div>
        </section>
    )
})

export default About