
class MockDb {
    constructor() {
        this.users = new Map();
        this.notes = new Map();
    }

    addUser(user) {
        this.users.set(user._id.toString(), user);
        return user;
    }

    getUser(userId) {
        return this.users.get(userId.toString());
    }

    addNote(note) {
        const userId = note.user.toString();
        if (!this.notes.has(userId)) {
            this.notes.set(userId, []);
        }
        this.notes.get(userId).unshift(note);
        return note;
    }

    getNotesByUser(userId) {
        return this.notes.get(userId.toString()) || [];
    }

    getNoteById(noteId) {
        for (const [userId, notes] of this.notes.entries()) {
            const note = notes.find(n => n._id.toString() === noteId.toString());
            if (note) return note;
        }
        return null;
    }

    deleteNote(noteId, userId) {
        const userNotes = this.notes.get(userId.toString());
        if (userNotes) {
            const index = userNotes.findIndex(n => n._id.toString() === noteId.toString());
            if (index !== -1) {
                userNotes.splice(index, 1);
                return true;
            }
        }
        return false;
    }

    updateUserCredits(userId, credits) {
        const user = this.getUser(userId);
        if (user) {
            user.credits = credits;
            if (credits <= 0) user.isCreditAvailable = false;
            return user;
        }
        return null;
    }
}

const mockDb = new MockDb();
export default mockDb;
