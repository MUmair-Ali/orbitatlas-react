import { Form } from 'react-router-dom'
import './styles/Contact.css'
import { memo, useCallback } from 'react'

const Contact = memo(() => {

    const handleFormSubmit = useCallback((formData) => {
        const formDataInput = Object.fromEntries(formData.entries())
        console.log(formDataInput)
    }, [])

    return (
        <section className='section-contact'>
            <h2 className='container-title'>Contact Us</h2>
            <div className='contact-wrapper container'>
                <Form method='POST' action={handleFormSubmit}>
                    <input className='form-control' type='text' name='name' required placeholder='Enter Your Name' />
                     <input className='form-control' type='email' name='email' required placeholder='Enter Your Email' />
                     <textarea className='form-control' name='message' rows={10} placeholder='Enter Your Message' required />
                     <button className='send-btn' type='submit' value="send">
                        <div className="svg-wrapper-1">
                            <div className="svg-wrapper">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 24 24"
                                width="24"
                                height="24"
                            >
                                <path fill="none" d="M0 0h24v24H0z"></path>
                                <path
                                fill="currentColor"
                                d="M1.946 9.315c-.522-.174-.527-.455.01-.634l19.087-6.362c.529-.176.832.12.684.638l-5.454 19.086c-.15.529-.455.547-.679.045L12 14l6-8-8 6-8.054-2.685z"
                                ></path>
                            </svg>
                            </div>
                        </div>
                        <span>Send</span>
                     </button>
                </Form>
            </div>
        </section>
    )
})

export default Contact