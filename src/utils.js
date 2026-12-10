import axios from "axios";

// Only http(s) values become clickable links; anything else is shown as plain text
export function isValidHttpUrl(value) {
    try {
        const { protocol } = new URL(value)
        return protocol === "http:" || protocol === "https:"
    } catch {
        return false
    }
}


async function getListForElf(id) {

    try {
        const response = await axios.get('/elfList/' + id);

        return response.data;
    } catch (error) {
        const errorMessage = error?.response?.data ? error.response.data : `Error getting elf ${id}`;
        console.error(errorMessage);

        throw new Error("Error getting elf. Do you have the right url?");
    }
}

export async function getElf(id) {
    try {
        const response = await axios.get('/elf/' + id);

        return response.data

    } catch (error) {
        const errorMessage = error?.response?.data ? error.response.data : `Error getting elf ${id}`;
        console.error(errorMessage);

        throw new Error("Error getting elf.");
    }
    
}

export async function deleteListItem(elfId, listItemId) {
    const list = await getListForElf(elfId);

    const newList = list.filter(e => e.id !== listItemId);

    await saveListForElf(elfId, newList)

}

export async function saveListForElf(id, list) {
    try {
        await axios.put('/elfList/' + id, list);

        return await getListForElf(id)
    } catch (error) {
        const errorMessage = error?.response?.data ? error.response.data : `Error getting elf ${id}`;
        console.error(errorMessage);

        if (error?.response?.status === 400) {
            throw new Error(typeof errorMessage === "string" ? errorMessage : "Invalid list");
        }
        throw new Error("Error saving elf list");
    }

}