import { motion, AnimatePresence } from "motion/react";
import styles from "./DashboardHome.module.css";
import { useAuth } from "../../context/AuthContext";
import { IoIosAddCircle } from "react-icons/io";
import { IoCalendarClearOutline } from "react-icons/io5";
import { GoClock } from "react-icons/go";
// import { FaAngleRight } from "react-icons/fa";
import { FaRegSquare, FaTrash } from "react-icons/fa";
import type { Task } from "../../types/auth";
import { useState, useEffect, useRef } from "react";
import { useSearch } from "../../context/SearchContext";







const DashboardHome = () => {
    const { user } = useAuth();

    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [newTask, setNewTask] = useState("");
    const [dueDate, setDueDate] = useState("");
    const [dueTime, setDueTime] = useState("");
    const dateInputRef = useRef<HTMLInputElement>(null);
    const [showConfirmationModal, setShowConfirmationModal] = useState(false);
    const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [message, setMessage] = useState("");
    const [now, setNow] = useState(new Date());
    const { searchTerm } = useSearch();


    const getDateString = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;


    }
    const [currentDate, setCurrentDate] = useState(
        getDateString(new Date()))

    useEffect(() => {
        const fetchTasks = async () => {
            try {
                const res = await fetch(
                    `${import.meta.env.VITE_API_URL}/tasks/get-tasks`, {
                    credentials: "include"
                }
                );

                if (!res.ok) {
                    throw new Error("Failed to fetch tasks");
                }
                const data: { tasks: Task[] } = await res.json();

                setTasks(data.tasks);
                console.log(data.tasks);

            } catch (err) {
                console.error(err)
            } finally {
                setLoading(false);
            }
        };

        fetchTasks();
    }, [])


    useEffect(() => {

        const updateDate = () => {
            const today = getDateString(new Date());

            if (today !== currentDate) {
                setCurrentDate(today);
            }
        }

        const now = new Date();

        const midnight = new Date();
        midnight.setHours(24, 0, 0, 0);

        const timeUntilMidnight = midnight.getTime() - now.getTime();

        const timeout = setTimeout(updateDate, timeUntilMidnight);

        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                updateDate();
            }
        };

        document.addEventListener("visibilitychange", handleVisibilityChange)

        return () => {
            clearTimeout(timeout);
            document.addEventListener("visibilitychange", handleVisibilityChange)
        };
    }, [currentDate]);

    useEffect(() => {
        if (!message) return;

        const timer = setTimeout(() => {
            setMessage("");
        }, 2000);

        return () => clearTimeout(timer);
    }, [message])

    useEffect(() => {
        const interval = setInterval(() => {
            setNow(new Date())
        }, 60 * 1000);

        return () => clearInterval(interval);
    }, [])


    const handleAddTask = async () => {
        if (!newTask.trim()) return

        try {
            const res = await fetch(
                `${import.meta.env.VITE_API_URL}/tasks/add-tasks`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        title: newTask,
                        category: "Inbox",
                        dueDate: dueDate || null,
                        dueTime: dueTime || null

                    })
                }
            );

            if (!res.ok) {
                throw new Error("Failed to create task");
            }

            const data = await res.json();
            setTasks((prevTasks) => [data.task, ...prevTasks]);
            setDueDate("");
            setDueTime("")
            setNewTask("");

        } catch (err) {
            console.error(err)
        }


    }

    const handleDeleteTask = async (task: Task): Promise<boolean> => {
        try {
            const res = await fetch(`${import.meta.env.VITE_API_URL}/tasks/${task._id}`,
                {
                    method: "DELETE",
                    credentials: "include"
                }
            );
            const data = await res.json();
            if (!res.ok) {

                throw new Error(data.message || "Failed to delete task")
            }

            setTasks(prevTasks =>
                prevTasks.filter(t => t._id !== task._id)
            );


            setMessage(data.message);


            return true;



        } catch (err) {
            console.error(err);
            return false;
        }
    }

    const toggleTask = async (task: Task) => {
        try {

            const res = await fetch(
                `${import.meta.env.VITE_API_URL}/tasks/${task._id}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        completed: !task.completed
                    })
                }

            );

            if (!res.ok) {
                throw new Error("Failed to update task");
            }

            const data: { task: Task } = await res.json();

            setTasks((prevTasks) =>
                prevTasks.map((item) =>
                    item._id === task._id ? data.task : item)
            );

        } catch (err) {
            console.error(err);
        }
    }



    const handleShortcut = (shortcut: string) => {
        const today = new Date();

        if (shortcut === "Inbox") {
            setDueDate("");
        }
        if (shortcut === "Tomorrow") {
            today.setDate(today.getDate() + 1);
            setDueDate(getDateString(today));
        }
        if (shortcut === "Next Week") {
            today.setDate(today.getDate() + 7);
            setDueDate(getDateString(today));
        }

    }

    const handleCustomDate = () => {
        dateInputRef.current?.showPicker();
    }

    const formattedDate = dueDate
        ? new Date(`${dueDate}T00:00:00`).toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric"
        })
        : "";

    const formattedTime = dueTime
        ? new Date(`2000-01-01T${dueTime}`).toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true
        }) : "";

    const isOverdue = (task: Task) => {

        if (task.completed || !task.dueDate && !task.dueTime) {
            return false;
        }

        const deadline = task.dueDate
            ? new Date(`${task.dueDate.slice(0, 10)}T00:00:00`)
            : new Date(now)

        if (task.dueTime) {

            const [hours, minutes] = task.dueTime.split(":").map(Number);

            deadline.setHours(hours, minutes, 0, 0);

        } else {
            deadline.setHours(23, 59, 59, 999);
        }

        return deadline <= now;
    }




    const visibleTasks = tasks.filter((task) => {
        if (!task.completed) return true;
        if (!task.completedAt) return false;

        return getDateString(new Date(task.completedAt)) === currentDate;
    })

    const sortedTasks = [...visibleTasks].sort((a, b) => {

        if (a.completed !== b.completed) {
            return a.completed ? 1 : -1
        }


        const aOverdue = isOverdue(a);
        const bOverdue = isOverdue(b);

        if (aOverdue !== bOverdue) {
            return aOverdue ? 1 : -1;
        }



        const today = getDateString(now);


        const aDate = a.dueDate ? a.dueDate.slice(0, 10) : today;
        const bDate = b.dueDate ? b.dueDate.slice(0, 10) : today;

        //Tasks without either date or time come first
        const aUnscheduled = !a.dueDate && !a.dueTime;
        const bUnscheduled = !b.dueDate && !b.dueTime;

        if (aUnscheduled && !bUnscheduled) return -1;
        if (!aUnscheduled && bUnscheduled) return 1;

        //Tasks without a time on a particular date come before timed tasks

        const aTime = a.dueTime || "00:00";
        const bTime = b.dueTime || "00:00";

        const aSchedule = `${aDate}T${aTime}`
        const bSchedule = `${bDate}T${bTime}`

        return aSchedule.localeCompare(bSchedule);

    });

    const filteredTasks = sortedTasks.filter((task) =>
        task.title.toLowerCase().includes(searchTerm.trim().toLowerCase()))

    const formatTaskDate = (date: string) => {
        return new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString("en-Us", {
            weekday: "short",
            month: "short",
            day: "numeric"
        });
    };

    const formatTaskTime = (time: string) => {
        return new Date(`2000-01-01T${time}`).toLocaleTimeString("en-Us", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true
        });
    };

    const minTime = dueDate === getDateString(new Date())
        ? `${String(new Date().getHours()).padStart(2, "0")}:${String(new Date().getMinutes()).padStart(2, "0")}`
        : undefined


    //top

    const currentHour = now.getHours();

    const greeting =
        currentHour < 12 ? "Good Morning"
            : currentHour < 18 ? "Good Afternoon "
                : "Good Evening ";

    const today = getDateString(now);

    const todaysTasks = visibleTasks.filter((task) => {
        const isDueToday = task.dueDate
            ? task.dueDate.slice(0, 10) === today
            : Boolean(task.dueTime);

        return isDueToday && !task.completed && !isOverdue(task);
    })

    const todaysTaskCount = todaysTasks.length;

    const upNextTasks = sortedTasks.filter((task) =>
        !task.completed &&
        !isOverdue(task) &&
        (task.dueDate || task.dueTime)
    ).slice(0, 2);




    return (
        <section className={styles.mainSection}>
            {loading && <h1>Loading...</h1>}

            <div className={styles.top}>

                <div className={styles.heading}>
                    <h1>{greeting}, {user?.name}</h1>
                    <span>You have {todaysTaskCount} tasks for today</span>
                </div>

                <div className={styles.upNext}>
                    <h3>Up Next</h3>
                    {upNextTasks.length > 0 ? (
                        upNextTasks.map((task) => (
                            <div className={styles.nextTask} key={task._id}>
                                <p>{task.title}</p>

                                <span>
                                    {task.dueDate ? formatTaskDate(task.dueDate)
                                        : "Today"}
                                    {task.dueTime && ` . ${formatTaskTime(task.dueTime)}`}
                                </span>

                            </div>
                        )
                        )) : (
                        <p className={styles.noUpcomingTasks}>
                            No upcoming tasks. You're all caught up!
                        </p>
                    )}
                </div>
            </div>


            {/* add task section */}

            <div className={styles.mainTaskContainer}>

                <div className={styles.addTaskContainer}>

                    <div className={styles.addTaskDiv}>
                        <div className={styles.addTaskWrapper}>
                            <IoIosAddCircle className={styles.addTaskIcon} />
                            <input
                                placeholder="Add task"
                                value={newTask}
                                onChange={(e) => setNewTask(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        handleAddTask();
                                    }
                                }}
                            />
                        </div>
                        <div className={styles.iconContainerDiv}>
                            <label className={styles.iconDiv}>
                                <IoCalendarClearOutline className={styles.icon} />
                                <input
                                    ref={dateInputRef}
                                    type="date"
                                    min={getDateString(new Date())}
                                    value={dueDate}
                                    onChange={(e) => { setDueDate(e.target.value) }}
                                />
                            </label>
                            <label className={styles.iconDiv}>
                                <GoClock className={styles.icon} />
                                <input
                                    type="time"
                                    min={minTime}
                                    value={dueTime}
                                    onChange={(e) => {
                                        const selectedTime = e.target.value;

                                        if (dueDate === getDateString(new Date()) &&
                                            selectedTime < minTime!) {
                                            return;
                                        }

                                        setDueTime(selectedTime)
                                    }}
                                />

                            </label>
                        </div>
                    </div>

                    {dueDate && (
                        <div className={styles.selectedDate}>
                            <IoCalendarClearOutline />
                            <span>{formattedDate}</span>
                            <button
                                type="button"
                                onClick={() => setDueDate("")}
                                aria-label="Remove due date">
                                ×
                            </button>
                        </div>
                    )}
                    {dueTime && (
                        <div className={styles.selectedDate}>
                            <IoCalendarClearOutline />
                            <span>{formattedTime}</span>
                            <button
                                type="button"
                                onClick={() => setDueTime("")}
                                aria-label="Remove due time">
                                ×
                            </button>
                        </div>
                    )}



                    <div className={styles.customDivs}>
                        <div className={styles.custom}
                            onClick={() => handleShortcut("Inbox")}>
                            <GoClock />
                            <span>Inbox</span>
                        </div>
                        <div className={styles.custom}
                            onClick={() => handleShortcut("Tomorrow")}>
                            <GoClock />
                            <span>Tomorrow</span>
                        </div>
                        <div className={styles.custom}
                            onClick={() => handleShortcut("Next Week")}>
                            <GoClock />
                            <span>Next Week</span>
                        </div>
                        <div className={styles.custom}
                            onClick={handleCustomDate}>
                            <GoClock />
                            <span>Custom</span>
                        </div>
                    </div>
                </div>

                {/* List container */}

                <div className={styles.listContainer}>

                    {tasks.length === 0 && <p>No tasks yet. Add one above!</p>}
                    <h2>Task List</h2>

                    {searchTerm.trim() && filteredTasks.length === 0 && tasks.length > 0 && (
                        <p className={styles.noSearchResults}>
                            No tasks found marching "{searchTerm}"
                        </p>
                    )}

                    <ul>
                        <AnimatePresence mode="popLayout">
                            {filteredTasks.map((task) => (
                                <motion.li key={task._id}
                                    layout
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    transition={{ duration: 0.25 }}
                                >
                                    <button
                                        type="button"
                                        onClick={() => toggleTask(task)}
                                        className={`${styles.completeButton} ${task.completed ? styles.completed : ""
                                            }`}
                                    >
                                        {task.completed ? "✓" : <FaRegSquare className={styles.listIcon} />}
                                    </button>

                                    <div className={styles.liDiv}>
                                        <div className={styles.individualLi}>
                                            <h5 className={task.completed ? styles.completedTitle : ""}
                                            >{task.title}</h5>
                                            <span>{task.category}</span>
                                        </div>

                                    </div>

                                    {isOverdue(task) && (
                                        <span className={styles.overdueBadge}>
                                            Overdue
                                        </span>
                                    )}
                                    <span className={task.completed ? styles.taskDueInfoCompleted : styles.taskDueInfo}>
                                        {task.dueDate
                                            ? <IoCalendarClearOutline />
                                            : task.dueTime
                                                ? <GoClock />
                                                : null
                                        }


                                        {task.dueDate && task.dueTime ?
                                            `Due ${formatTaskDate(task.dueDate)} at ${formatTaskTime(task.dueTime)}` :
                                            task.dueDate ?
                                                `Due ${formatTaskDate(task.dueDate)}` :
                                                task.dueTime ? `Due at ${formatTaskTime(task.dueTime)}` :
                                                    ""}</span>

                                    <button
                                        type="button"
                                        className={styles.deleteTaskButton}
                                        onClick={() => {
                                            setTaskToDelete(task);
                                            setShowConfirmationModal(true);
                                        }}
                                        aria-label="Delete task"
                                    ><FaTrash /></button>

                                </motion.li>
                            ))}

                        </AnimatePresence>

                    </ul>

                </div>
            </div>

            {showConfirmationModal && (
                <>
                    <div className={styles.modalOverlay}>
                        <div className={styles.confirmationModal}>
                            <h3>Delete task?</h3>
                            <p>
                                Are you sure you want to delete
                                "{taskToDelete?.title}"?
                                This action cannot be undone.
                            </p>
                            <div className={styles.modalActions}>
                                <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => {
                                        setShowConfirmationModal(false)
                                        setTaskToDelete(null)
                                    }}>Cancel</button>
                                <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={async () => {
                                        if (!taskToDelete) return;
                                        setIsDeleting(true);
                                        const success = await handleDeleteTask(taskToDelete)

                                        setIsDeleting(false);
                                        if (success) {
                                            setShowConfirmationModal(false);
                                            setTaskToDelete(null);
                                        }

                                    }}>{isDeleting ? "Deleting..." : "Delete"}</button>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {message && (
                <div className={styles.messageDiv}>
                    <p>{message}</p>
                </div>
            )}


        </section>
    )


};

export default DashboardHome;