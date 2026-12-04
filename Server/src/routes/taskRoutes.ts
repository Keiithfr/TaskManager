import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import Task from "../models/Task.js";

const router = Router();

router.post("/add-tasks", authMiddleware,
    async (req, res) => {

        try {
            const { title, category, dueDate, dueTime } = req.body;
            if (!title || !title.trim()) {
                return res.status(400).json({
                    message: "Task title is required"
                });
            }

            if (dueDate) {
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                const selectedDate = new Date(`${dueDate}T00:00:00`);

                if (isNaN(selectedDate.getTime())) {
                    return res.status(400).json({
                        message: "Invalid due date"
                    })
                }

                if (selectedDate < today) {
                    return res.status(400).json({
                        message: "Due date cannot be in the past"
                    })
                }
            }


            if (dueDate && dueTime) {
                const now = new Date();

                const selectedDateTime = new Date(`${dueDate}T${dueTime}:00`)

                if (isNaN(selectedDateTime.getTime())) {
                    return res.status(400).json({
                        message: "Invalid due time"
                    });
                }
                if (selectedDateTime <= now) {
                    return res.status(400).json({
                        message: "Due time cannot be in the past"
                    })
                }



            }

            const task = await Task.create({
                userId: req.user!.id,
                title,
                category,
                dueDate,
                dueTime
            });

            res.status(201).json({
                message: "Task created successfully",
                task
            });

        } catch (err) {
            console.error(err);
            res.status(500).json({
                message: "Server error"
            });
        }

    });


router.get("/get-tasks", authMiddleware,
    async (req, res) => {
        try {
            const tasks = await Task.find({
                userId: req.user!.id
            }).sort({ createdAt: -1 });

            return res.status(200).json({ tasks })

        } catch (err) {
            console.error(err)

            return res.status(500).json({
                message: "Server error"
            })
        }

    });


router.patch("/:id", authMiddleware, async (req, res) => {
    try {
        const { completed } = req.body;

        if (typeof completed !== "boolean") {
            return res.status(400).json({
                message: "Invalid completion status"
            });
        }

        const task = await Task.findOneAndUpdate(
            {
                _id: req.params.id,
                userId: req.user!.id
            },
            { completed, completedAt: completed ? new Date() : null },
            { returnDocument: "after" }
        );

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }
        return res.status(200).json({ task });

    } catch (err) {
        console.error(err);
        return res.status(500).json({
            message: "Server error"
        })
    }
});


router.delete("/:id", authMiddleware, async (req, res) => {
    try {
        const task = await Task.findOneAndDelete({
            _id: req.params.id,
            userId: req.user!.id
        });

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        return res.status(200).json({
            message: "Task deleted successfully"
        })

    } catch (err) {
        console.error(err)
        return res.status(500).json({
            message: "Server error"
        })
    }
})


export default router