import { useState, useEffect } from "react";
import { useParams } from "react-router";
import { getElf, deleteListItem, saveListForElf } from "../utils";
import SantaList from "../components/santaList";

export default function Elf() {

    const [loadingMessage, setLoadingMessage] = useState("Loading...")
    const [elfData, setElfData] = useState(null)
    const [elfList, setElfList] = useState([])
    const [newListItemLink, setNewListItemLink] = useState("")
    const [newListnewListItemLinkNotes, setNewListnewListItemLinkNotes] = useState("")
    const [errorMessage, setErrorMessage] = useState()

    const { elfId } = useParams()

    useEffect(() => {
        if (!elfId) return

        const loadElf = async () => {
            try {
                setElfData(await getElf(elfId))
            } catch (error) {
                setLoadingMessage("Hmmm something went wrong. Do you have the correct url?")
            }
        }

        loadElf()
    }, [elfId])

    useEffect(() => {
        if (elfData) {
            setElfList(elfData.list)
        }
    }, [elfData])

    const onDeleteListItem = async (id) => {
        try {
            await deleteListItem(elfId, id)
            const newElfData = await getElf(elfId)

            if (newElfData) {
                setElfList(newElfData.list)
            }
        } catch (error) {
            setErrorMessage(error.message)
        }
    }
    
      const errorAlert= ( 
        errorMessage && 
        <div className="alert alert-danger" role="alert">
          Error: {errorMessage}
           </div> 
      )
    
      const clearError = () => {
        setErrorMessage(null)
      }
    
      const onInputChange = (input, event) => {
        clearError()
        input(event.target.value)
    
      }

      const onSubmit = async () => {

        const link = newListItemLink.trim()

        if (!link) {
            setErrorMessage("Enter a product link or name.")
            return
        }

        const newListItem = {"id": crypto.randomUUID(), "link": link, "notes": newListnewListItemLinkNotes}
        const newList = [...elfList, newListItem]

        try {
            const savedList = await saveListForElf(elfId, newList)
            setElfList(savedList)

            setNewListItemLink("")
            setNewListnewListItemLinkNotes("")
        } catch (error) {
            setErrorMessage(error.message)
        }
      }

      const newItemForm = (
        <form>
        <div className="mb-3 w-75 ">
            <label htmlFor="link" className="form-label">
                Product link or name
            </label>
            <input type="text" className="form-control" id="link"
                value={newListItemLink} onChange={(change) => onInputChange(setNewListItemLink, change)} aria-describedby="link-hint" required />
            <div id="link-hint" className="form-text">Add https:// to the start of a web address to make it a clickable link</div>
        </div>
        <div className="mb-3 w-75">
            <label htmlFor="description" className="form-label">
                Description (optional)
            </label>
            <textarea
                className="form-control"
                id="description"
                value={newListnewListItemLinkNotes}
                onChange={(change) => onInputChange(setNewListnewListItemLinkNotes, change)}
                style={{ height: "300px" }}
            />
        </div>
        <button type="button" className="btn btn-primary" onClick={onSubmit}>
            Submit
        </button>
    </form>
      )


    if (!elfData) return (<>{loadingMessage}</>)

    return (
        <div className="container">
            <h1 className="text-center">Secret Santa!</h1>

            <p>Hi <strong>{elfData.name}</strong>! You're the secret santa for <strong>{elfData.santaToObject.name}</strong></p>

            <p>Please add items to your list below and click on the <strong>{elfData.santaToObject.name}'s Wish List</strong> tab to see what {elfData.santaToObject.name} has on their list</p>

            <nav>
                <div className="nav nav-tabs" id="nav-tab" role="tablist">
                    <button className="nav-link active" id="self-tab" data-bs-toggle="tab" data-bs-target="#nav-home" type="button" role="tab" aria-controls="nav-home" aria-selected="true">Your list</button>
                    <button className="nav-link" id="santa-tab" data-bs-toggle="tab" data-bs-target="#nav-profile" type="button" role="tab" aria-controls="nav-profile" aria-selected="false">{elfData.santaToObject.name}'s Wish list</button>
                </div>
            </nav>
            <div className="tab-content" id="nav-tabContent">
                <div className="tab-pane fade show active" id="nav-home" role="tabpanel" aria-labelledby="self-tab">
                    <div className="container"><SantaList list={elfList} editable onDelete={onDeleteListItem} /></div>
                    
                    <div className="container mt-5">
                        {errorAlert}
                        <h3>Add Item</h3>{newItemForm}</div>
                    </div>
                <div className="tab-pane fade" id="nav-profile" role="tabpanel" aria-labelledby="santa-tab"><SantaList list={elfData.santaToObject.list}
                    editable={false} /></div>
            </div>

            
        </div>
    )
}