import { isValidHttpUrl } from "../utils"

const MAX_LINK_LENGTH = 100

function truncate(text) {
    return text.length > MAX_LINK_LENGTH ? text.substring(0, MAX_LINK_LENGTH) + "..." : text
}

export default function SantaList(props) {
    const { list, editable = false, onDelete } = props

    const listItems = list.map(item => {
        const deleteButton = editable ? <button type="button" className="btn btn-danger" onClick={() => {onDelete(item.id)}}>delete</button> : <></>
        // Only http(s) links become anchors; anything else (a product name, or e.g. javascript:) is shown as plain text.
        // Long URLs are shortened for display (the href and title keep the full URL); names are shown in full.
        const link = isValidHttpUrl(item.link)
            ? <a href={item.link} title={item.link} target="_blank" rel="noopener noreferrer" className="text-break"><p className="mb-1">{truncate(item.link)}</p></a>
            : <p className="mb-1 text-break">{item.link}</p>
        return (
            <li className="list-group-item" key={item.id}>
                <div className="d-flex w-100 justify-content-between">{link}
                    {deleteButton}
                </div>
                <small>{item.notes}</small>
            </li>
        )
    })

    if(listItems.length === 0) {
        listItems.push(
            <li className="list-group-item" key="empty">
                No items yet!
            </li>
        )
    }

    return (
        <ul className="list-group">
            {listItems}
        </ul>
    )
}
